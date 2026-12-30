import "server-only";

import { and, asc, eq, gt, gte, inArray, isNull, lt, lte } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { appointmentAvailability, appointmentBlockedDates, appointments, appointmentTypes } from "@/db/schema";
import { appointmentStaffEmail, appointmentVisitorEmail } from "@/emails/appointment";
import { logActivity } from "./activity";
import { sendEmail } from "./email";
import { getEmailBrand } from "./email/brand";
import { AppError } from "./errors";
import { notifyStaff } from "./notifications";
import { enforceRateLimit } from "./rate-limit";
import { getSettings } from "./settings";
import { addDays, weekdayOf, zonedDate, zonedMoment } from "./time-zone";
import { message, visitorFields } from "./visitor";

/** Statuses that hold their time. The database constraint uses the same list. */
export const activeStatuses = ["pending", "confirmed", "rescheduled"] as const;

const minute = 60_000;
const maxUpcomingPerVisitor = 3;

export type OpenDay = { date: string; slots: { startsAt: string; label: string }[] };

export type Slot = { date: string; startsAt: Date; endsAt: Date; capacity: number };

export async function listAppointmentTypes() {
  return db
    .select({ id: appointmentTypes.id, name: appointmentTypes.name, description: appointmentTypes.description, durationMinutes: appointmentTypes.durationMinutes })
    .from(appointmentTypes)
    .where(eq(appointmentTypes.isActive, true))
    .orderBy(asc(appointmentTypes.position), asc(appointmentTypes.name));
}

/** Every time a visitor could still choose, for an appointment of this length. */
export async function findOpenSlots(durationMinutes: number, now: Date): Promise<Slot[]> {
  const { timeZone, minNoticeHours, maxDaysAhead } = await getSettings("appointments");
  const today = zonedDate(now, timeZone);
  const lastDay = addDays(today, maxDaysAhead);
  const earliest = now.getTime() + minNoticeHours * 60 * minute;

  const [windows, blocked, taken] = await Promise.all([
    db.select().from(appointmentAvailability).orderBy(asc(appointmentAvailability.startsAt)),
    db.select({ date: appointmentBlockedDates.date }).from(appointmentBlockedDates).where(and(gte(appointmentBlockedDates.date, today), lte(appointmentBlockedDates.date, lastDay))),
    db
      .select({ startsAt: appointments.startsAt, endsAt: appointments.endsAt, seat: appointments.seat })
      .from(appointments)
      .where(
        and(
          inArray(appointments.status, [...activeStatuses]),
          isNull(appointments.deletedAt),
          gt(appointments.endsAt, now),
          lt(appointments.startsAt, zonedMoment(addDays(lastDay, 1), "00:00", timeZone)),
        ),
      ),
  ]);
  const closed = new Set(blocked.map(({ date }) => date));

  const slots = new Map<number, Slot>();
  for (let date = today; date <= lastDay; date = addDays(date, 1)) {
    if (closed.has(date)) continue;
    for (const window of windows.filter(({ weekday }) => weekday === weekdayOf(date))) {
      const end = zonedMoment(date, window.endsAt, timeZone).getTime();
      let start = zonedMoment(date, window.startsAt, timeZone).getTime();
      for (; start + durationMinutes * minute <= end; start += durationMinutes * minute) {
        if (start < earliest || slots.has(start)) continue;
        const finish = start + durationMinutes * minute;
        const busySeats = new Set(taken.filter((other) => other.startsAt.getTime() < finish && other.endsAt.getTime() > start).map(({ seat }) => seat));
        const hasRoom = Array.from({ length: window.capacity }, (_, i) => i + 1).some((seat) => !busySeats.has(seat));
        if (hasRoom) slots.set(start, { date, startsAt: new Date(start), endsAt: new Date(finish), capacity: window.capacity });
      }
    }
  }
  return [...slots.values()].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}

/** The open times, grouped by day, as the booking form shows them. It says nothing about who has booked. */
export async function getOpenDays(durationMinutes: number, now = new Date()): Promise<OpenDay[]> {
  const [slots, { timeZone }] = await Promise.all([findOpenSlots(durationMinutes, now), getSettings("appointments")]);
  const clock = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" });
  const days = new Map<string, OpenDay>();
  for (const { date, startsAt } of slots) {
    const day = days.get(date) ?? { date, slots: [] };
    day.slots.push({ startsAt: startsAt.toISOString(), label: clock.format(startsAt).toLowerCase() });
    days.set(date, day);
  }
  return [...days.values()];
}

export const appointmentFields = ["typeId", "startsAt", "name", "email", "phone", "contactMethod", "message", "consent"] as const;

export const appointmentSchema = z
  .object({
    ...visitorFields,
    typeId: z.uuid("Choose what the appointment is for."),
    startsAt: z.iso.datetime("Choose a day and time.").transform((value) => new Date(value)),
    contactMethod: z.enum(["email", "phone", "whatsapp"], "Choose how we should contact you."),
    message: message(2000),
  })
  .refine((value) => value.contactMethod === "email" || value.phone, { path: ["phone"], message: "Add your phone number, or choose email instead." });

const slotTaken = () => new AppError("conflict", "Someone has just taken that time. Please choose another.");

export async function requestAppointment({ consent: _consent, typeId, startsAt, ...visitor }: z.output<typeof appointmentSchema>, now = new Date()) {
  await enforceRateLimit("appointment-email", visitor.email, { max: 10, windowSeconds: 86_400 });

  const [type] = await db.select().from(appointmentTypes).where(and(eq(appointmentTypes.id, typeId), eq(appointmentTypes.isActive, true)));
  if (!type) throw new AppError("conflict", "That kind of appointment is no longer offered. Please choose another.");

  const upcoming = await db.$count(
    appointments,
    and(eq(appointments.email, visitor.email), inArray(appointments.status, [...activeStatuses]), isNull(appointments.deletedAt), gt(appointments.startsAt, now)),
  );
  if (upcoming >= maxUpcomingPerVisitor) throw new AppError("conflict", `You already have ${maxUpcomingPerVisitor} upcoming appointments. Please contact us to change one.`);

  // The visitor's page may be old, or the request made up: only times that are open right now are accepted.
  const slot = (await findOpenSlots(type.durationMinutes, now)).find((open) => open.startsAt.getTime() === startsAt.getTime());
  if (!slot) throw slotTaken();

  const { autoConfirm } = await getSettings("appointments");
  for (let seat = 1; seat <= slot.capacity; seat++) {
    try {
      return await db.transaction(async (tx) => {
        const [created] = await tx
          .insert(appointments)
          .values({ ...visitor, typeId, startsAt: slot.startsAt, endsAt: slot.endsAt, seat, status: autoConfirm ? "confirmed" : "pending", consentedAt: now })
          .returning({ id: appointments.id, status: appointments.status });
        await logActivity({ actorId: null, action: "appointment.requested", entity: { type: "appointment", id: created!.id }, details: { status: created!.status } }, tx);
        return created!;
      });
    } catch (error) {
      // PostgreSQL refused because the seat is in use, possibly since a moment ago. Try the next one.
      if (!isOverlap(error)) throw error;
    }
  }
  throw slotTaken();
}

export function isOverlap(error: unknown) {
  const cause = (error as { cause?: { code?: string; constraint?: string } }).cause;
  return cause?.code === "23P01" && cause.constraint === "appointments_no_overlap";
}

/** Everything an email about an appointment needs, or null when the appointment is gone. */
export async function loadAppointmentForEmail(id: string) {
  const [row] = await db.select({ appointment: appointments, type: appointmentTypes.name }).from(appointments).innerJoin(appointmentTypes, eq(appointmentTypes.id, appointments.typeId)).where(eq(appointments.id, id));
  if (!row) return null;
  const [brand, { notifyAddress }, { timeZone }] = await Promise.all([getEmailBrand(), getSettings("email"), getSettings("appointments")]);
  return { ...row, brand, notifyAddress, timeZone, when: formatAppointmentTime(row.appointment.startsAt, timeZone), entity: { type: "appointment", id } };
}

/** Runs after the visitor has their answer. */
export async function announceAppointment(id: string) {
  const [data, { pushOnAppointment, emailOnAppointment }] = await Promise.all([loadAppointmentForEmail(id), getSettings("notifications")]);
  if (!data) return;
  const { appointment, type, brand, notifyAddress, when, entity } = data;
  await Promise.all([
    emailOnAppointment && sendEmail({ to: notifyAddress, template: "appointment-staff", content: appointmentStaffEmail(brand, { ...appointment, type, when }), replyTo: appointment.email, entity }),
    sendEmail({
      to: appointment.email,
      template: appointment.status === "confirmed" ? "appointment-confirmed" : "appointment-received",
      content: appointmentVisitorEmail(brand, { name: appointment.name, type, when, confirmed: appointment.status === "confirmed" }),
      replyTo: notifyAddress,
      entity,
    }),
    notifyStaff({
      permission: "appointments.manage",
      kind: "appointment",
      title: `${appointment.name} asked for an appointment`,
      body: `${type}, ${when}`,
      href: `/admin/appointments/${id}`,
      push: pushOnAppointment ? { title: "New appointment request", body: "Open the admin to see it." } : undefined,
    }),
  ]);
}

export const formatAppointmentTime = (moment: Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).format(moment);
