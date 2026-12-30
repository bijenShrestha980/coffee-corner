import "server-only";

import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, lt, lte } from "drizzle-orm";
import { z } from "zod";

import type { Staff } from "@/auth/staff";
import { db, type Transaction } from "@/db";
import { appointmentAvailability, appointmentBlockedDates, appointments, appointmentStatus, appointmentTypes } from "@/db/schema";
import { type AppointmentChange, appointmentChangedEmail } from "@/emails/appointment";
import { type AppointmentStatus, appointmentSteps } from "@/features/admin/labels";
import { logActivity } from "@/server/activity";
import { activeStatuses, findOpenSlots, formatAppointmentTime, isOverlap, loadAppointmentForEmail } from "@/server/appointments";
import { sendEmail } from "@/server/email";
import { AppError } from "@/server/errors";
import { getSettings } from "@/server/settings";
import { addDays, weekdayOf, zonedDate, zonedMoment } from "@/server/time-zone";
import { gone, InvalidInput, parseInput } from "./action";
import { contains, oneOf, pageSize } from "./query";
import { getTrail, listNotes } from "./visitors";

const columns = {
  id: appointments.id,
  name: appointments.name,
  email: appointments.email,
  phone: appointments.phone,
  status: appointments.status,
  startsAt: appointments.startsAt,
  endsAt: appointments.endsAt,
  createdAt: appointments.createdAt,
  type: appointmentTypes.name,
};
export type AppointmentRow = Awaited<ReturnType<typeof listAppointments>>["rows"][number];

export type AppointmentFilters = { q: string; status: string; type: string; view: string };

/** `view` is "upcoming" (the default), "past", "all" or "archived". */
export async function listAppointments({ q, status, type, view }: AppointmentFilters, page = 1, limit = pageSize, now = new Date()) {
  const typeId = z.uuid().safeParse(type).data;
  const chosen = oneOf(status, appointmentStatus.enumValues);
  const past = view === "past" || view === "all" || view === "archived";
  const where = and(
    view === "archived" ? isNotNull(appointments.deletedAt) : isNull(appointments.deletedAt),
    chosen ? eq(appointments.status, chosen) : undefined,
    typeId ? eq(appointments.typeId, typeId) : undefined,
    view === "past" ? lt(appointments.endsAt, now) : past ? undefined : gte(appointments.endsAt, now),
    contains(q, appointments.name, appointments.email, appointments.phone, appointments.message),
  );
  const [rows, total] = await Promise.all([
    db
      .select(columns)
      .from(appointments)
      .innerJoin(appointmentTypes, eq(appointmentTypes.id, appointments.typeId))
      .where(where)
      .orderBy(past ? desc(appointments.startsAt) : asc(appointments.startsAt), asc(appointments.id))
      .limit(limit)
      .offset((page - 1) * limit),
    db.$count(appointments, where),
  ]);
  return { rows, total };
}

/** The weeks that contain a month such as "2027-01", with the appointments of each day. */
export async function getCalendar(month: string, now = new Date()) {
  const { timeZone } = await getSettings("appointments");
  const today = zonedDate(now, timeZone);
  const current = /^20\d{2}-(0[1-9]|1[0-2])$/.test(month) ? month : today.slice(0, 7);
  const first = `${current}-01`;
  const next = addDays(first, 32).slice(0, 7);
  const start = addDays(first, -weekdayOf(first));
  const lastDay = addDays(`${next}-01`, -1);
  const end = addDays(lastDay, 6 - weekdayOf(lastDay));

  const [rows, blocked] = await Promise.all([
    db
      .select(columns)
      .from(appointments)
      .innerJoin(appointmentTypes, eq(appointmentTypes.id, appointments.typeId))
      .where(
        and(
          isNull(appointments.deletedAt),
          inArray(appointments.status, [...activeStatuses, "completed"]),
          gte(appointments.startsAt, zonedMoment(start, "00:00", timeZone)),
          lt(appointments.startsAt, zonedMoment(addDays(end, 1), "00:00", timeZone)),
        ),
      )
      .orderBy(asc(appointments.startsAt)),
    db.select({ date: appointmentBlockedDates.date, reason: appointmentBlockedDates.reason }).from(appointmentBlockedDates).where(and(gte(appointmentBlockedDates.date, start), lte(appointmentBlockedDates.date, end))),
  ]);
  const clock = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" });
  const byDay = Map.groupBy(rows, (row) => zonedDate(row.startsAt, timeZone));
  const closed = new Map(blocked.map(({ date, reason }) => [date, reason]));
  const days = [];
  for (let date = start; date <= end; date = addDays(date, 1)) {
    days.push({
      date,
      inMonth: date.startsWith(current),
      isToday: date === today,
      closed: closed.has(date) ? closed.get(date) || "Closed" : null,
      appointments: (byDay.get(date) ?? []).map((row) => ({ ...row, time: clock.format(row.startsAt).toLowerCase() })),
    });
  }
  return { month: current, previous: addDays(first, -1).slice(0, 7), next, days };
}

export async function getAppointment(id: string) {
  const [row] = await db.select({ appointment: appointments, type: { name: appointmentTypes.name, durationMinutes: appointmentTypes.durationMinutes } }).from(appointments).innerJoin(appointmentTypes, eq(appointmentTypes.id, appointments.typeId)).where(eq(appointments.id, id));
  if (!row) return null;
  const [notes, trail, { timeZone }] = await Promise.all([listNotes("appointment", id), getTrail("appointment", id), getSettings("appointments")]);
  return { ...row.appointment, type: row.type, when: formatAppointmentTime(row.appointment.startsAt, timeZone), started: row.appointment.startsAt <= new Date(), notes, ...trail };
}

const longDay = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** Free times for moving an appointment, written the way the date and time box writes them. */
export async function listOpenTimes(minutes: number) {
  const [slots, { timeZone }] = await Promise.all([findOpenSlots(minutes, new Date()), getSettings("appointments")]);
  const clock = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" });
  const clock24 = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit" });
  return [...Map.groupBy(slots, ({ date }) => date)].map(([date, list]) => ({
    day: longDay.format(new Date(`${date}T00:00:00Z`)),
    slots: list.map(({ startsAt }) => ({ value: `${date}T${clock24.format(startsAt)}`, label: clock.format(startsAt).toLowerCase() })),
  }));
}

/** The email to send once the change is saved, or null when the visitor needs none. */
export type Announcement = { id: string; change: AppointmentChange; previous?: string; message?: string } | null;

const message = z.string().trim().max(1000, "Use at most 1000 characters.");
const stepSchema = z.object({ status: z.enum(["confirmed", "completed", "cancelled", "rejected"], "Choose what to do."), message });

export async function changeAppointmentStatus(id: string, input: unknown, staff: Staff, now = new Date()): Promise<Announcement> {
  const { status, message } = parseInput(stepSchema, input);
  const before = await placeOnSeat(async (tx, seat) => {
    const row = await lockAppointment(tx, id);
    // Two people may have had the page open. The second one finds out here.
    if (!appointmentSteps[row.status].includes(status)) throw new AppError("conflict", "This appointment has changed in the meantime. Reload the page to see it.");
    if (status === "completed" && row.startsAt > now) throw new AppError("conflict", "This appointment has not started yet.");
    const wasActive = isActive(row.status);
    const values = { status, ...(isActive(status) && !wasActive && { seat }) };
    await tx.update(appointments).set(values).where(eq(appointments.id, id));
    await logActivity({ actorId: staff.id, action: "appointment.status_changed", entity: { type: "appointment", id }, details: { from: row.status, to: status } }, tx);
    return row;
  }, id);
  // Completing, or undoing that, is bookkeeping. So is anything about a time that has passed.
  if (status === "completed" || before.status === "completed" || before.startsAt <= now) return null;
  return { id, change: status, message };
}

const rescheduleSchema = z.object({ startsAt: z.string().regex(/^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Choose a day and time."), message });

/** Staff may choose times outside the opening hours. A time that is already taken is still refused by the database. */
export async function rescheduleAppointment(id: string, input: unknown, staff: Staff, now = new Date()): Promise<Announcement> {
  const data = parseInput(rescheduleSchema, input);
  const { timeZone } = await getSettings("appointments");
  const startsAt = zonedMoment(data.startsAt.slice(0, 10), data.startsAt.slice(11), timeZone);
  if (!(startsAt > now)) throw new InvalidInput({ startsAt: "Choose a time in the future." });

  const before = await placeOnSeat(
    async (tx, seat) => {
      const row = await lockAppointment(tx, id);
      if (row.status === "completed") throw new AppError("conflict", "This appointment is completed, so it cannot be moved.");
      if (row.startsAt.getTime() === startsAt.getTime() && isActive(row.status)) throw new InvalidInput({ startsAt: "This is the current time." });
      const endsAt = new Date(startsAt.getTime() + (row.endsAt.getTime() - row.startsAt.getTime()));
      await tx.update(appointments).set({ startsAt, endsAt, seat, status: "rescheduled" }).where(eq(appointments.id, id));
      await logActivity(
        { actorId: staff.id, action: "appointment.rescheduled", entity: { type: "appointment", id }, details: { from: row.startsAt.toISOString(), to: startsAt.toISOString() } },
        tx,
      );
      return row;
    },
    id,
    startsAt,
  );
  return { id, change: "rescheduled", previous: formatAppointmentTime(before.startsAt, timeZone), message: data.message };
}

/** Never throws. The delivery is recorded, and staff can see it on the appointment. */
export async function announceChange(announcement: Announcement) {
  if (!announcement) return;
  const { id, change, previous, message } = announcement;
  const data = await loadAppointmentForEmail(id);
  if (!data) return;
  const { appointment, type, brand, notifyAddress, when, entity } = data;
  await sendEmail({
    to: appointment.email,
    template: `appointment-${change}`,
    content: appointmentChangedEmail(brand, { change, name: appointment.name, type, when, previous, message }),
    replyTo: notifyAddress,
    entity,
  });
}

const isActive = (status: AppointmentStatus) => activeStatuses.some((active) => active === status);

async function lockAppointment(tx: Transaction, id: string) {
  const [row] = await tx.select().from(appointments).where(and(eq(appointments.id, id), isNull(appointments.deletedAt))).for("update");
  if (!row) throw gone();
  return row;
}

/** Tries each parallel place of that time in turn. The exclusion constraint decides whether one is free. */
async function placeOnSeat<T>(work: (tx: Transaction, seat: number) => Promise<T>, id: string, startsAt?: Date): Promise<T> {
  const capacity = await capacityAt(id, startsAt);
  for (let seat = 1; seat <= capacity; seat++) {
    try {
      return await db.transaction((tx) => work(tx, seat));
    } catch (error) {
      if (!isOverlap(error)) throw error;
    }
  }
  throw new AppError("conflict", "Another appointment already uses that time. Choose a different one.");
}

/** How many appointments may run at that time. One outside the opening hours. */
async function capacityAt(id: string, startsAt?: Date) {
  const { timeZone } = await getSettings("appointments");
  const moment = startsAt ?? (await db.select({ startsAt: appointments.startsAt }).from(appointments).where(eq(appointments.id, id)))[0]?.startsAt;
  if (!moment) throw gone();
  const date = zonedDate(moment, timeZone);
  const windows = await db.select().from(appointmentAvailability).where(eq(appointmentAvailability.weekday, weekdayOf(date)));
  const open = windows.filter((window) => zonedMoment(date, window.startsAt, timeZone) <= moment && moment < zonedMoment(date, window.endsAt, timeZone));
  return Math.max(1, ...open.map((window) => window.capacity));
}

/* Availability */

const clockTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time.");
const hoursSchema = z
  .array(z.object({ weekday: z.number().int().min(0).max(6), startsAt: clockTime, endsAt: clockTime, capacity: z.number("Enter a number.").int("Enter a whole number.").min(1, "Use at least 1.").max(50, "Use at most 50.") }))
  .max(70)
  .superRefine((windows, context) => {
    windows.forEach((window, i) => {
      if (window.startsAt >= window.endsAt) context.addIssue({ code: "custom", path: [i, "endsAt"], message: "The end must be after the start." });
      const clash = windows.some((other, j) => j < i && other.weekday === window.weekday && other.startsAt < window.endsAt && window.startsAt < other.endsAt);
      if (clash) context.addIssue({ code: "custom", path: [i, "startsAt"], message: "This overlaps another time on the same day." });
    });
  });

export async function getAvailability() {
  const { timeZone } = await getSettings("appointments");
  const [hours, blocked] = await Promise.all([
    db.select().from(appointmentAvailability).orderBy(asc(appointmentAvailability.weekday), asc(appointmentAvailability.startsAt)),
    db.select().from(appointmentBlockedDates).where(gte(appointmentBlockedDates.date, zonedDate(new Date(), timeZone))).orderBy(asc(appointmentBlockedDates.date)),
  ]);
  return {
    hours: hours.map(({ weekday, startsAt, endsAt, capacity }) => ({ weekday, startsAt: startsAt.slice(0, 5), endsAt: endsAt.slice(0, 5), capacity })),
    blocked: blocked.map(({ id, date, reason }) => ({ id, date, reason })),
  };
}

/** Replaces the whole week. Appointments that are already booked stay as they are. */
export async function saveWeeklyHours(input: unknown, staff: Staff) {
  const windows = parseInput(hoursSchema, input);
  await db.transaction(async (tx) => {
    await tx.delete(appointmentAvailability);
    if (windows.length > 0) await tx.insert(appointmentAvailability).values(windows);
    await logActivity({ actorId: staff.id, action: "availability.hours_changed" }, tx);
  });
}

const day = z.iso.date("Choose a date.").startsWith("20", "Choose a date in this century.");
const closedSchema = z
  .object({ from: day, to: z.union([z.literal(""), day], "Choose a date."), reason: z.string().trim().max(120, "Use at most 120 characters.") })
  .transform((value) => ({ ...value, to: value.to || value.from }))
  .refine(({ from, to }) => to >= from, { path: ["to"], message: "The last day must not be before the first." })
  .refine(({ from, to }) => to <= addDays(from, 92), { path: ["to"], message: "Close at most three months at a time." });

/** Answers how many appointments are already booked on those days: they are not cancelled automatically. */
export async function closeDates(input: unknown, staff: Staff) {
  const { from, to, reason } = parseInput(closedSchema, input);
  const { timeZone } = await getSettings("appointments");
  const dates: string[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) dates.push(date);
  await db.transaction(async (tx) => {
    await tx
      .insert(appointmentBlockedDates)
      .values(dates.map((date) => ({ date, reason, createdBy: staff.id })))
      .onConflictDoUpdate({ target: appointmentBlockedDates.date, set: { reason } });
    await logActivity({ actorId: staff.id, action: "availability.dates_closed", details: { from, to } }, tx);
  });
  const booked = await db.$count(
    appointments,
    and(
      isNull(appointments.deletedAt),
      inArray(appointments.status, [...activeStatuses]),
      gte(appointments.startsAt, zonedMoment(from, "00:00", timeZone)),
      lt(appointments.startsAt, zonedMoment(addDays(to, 1), "00:00", timeZone)),
    ),
  );
  return { booked };
}

export async function reopenDate(id: string, staff: Staff) {
  await db.transaction(async (tx) => {
    const [row] = await tx.delete(appointmentBlockedDates).where(eq(appointmentBlockedDates.id, id)).returning();
    if (row) await logActivity({ actorId: staff.id, action: "availability.date_reopened", details: { date: row.date } }, tx);
  });
}
