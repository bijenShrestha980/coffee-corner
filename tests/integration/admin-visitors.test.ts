import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import type { Staff } from "@/auth/staff";
import { db } from "@/db";
import { activityLogs, appointmentAvailability, appointmentBlockedDates, appointments, appointmentTypes, emailMessages, inquiries, inquiryNotes } from "@/db/schema";
import { addNoteAction, changeAppointmentStatusAction, closeDatesAction, eraseEntryAction, rescheduleAppointmentAction, resendInquiryEmailAction, saveWeeklyHoursAction, setArchivedAction, setInquiryStatusAction } from "@/features/admin/actions/visitors";
import type { ActionResult } from "@/features/admin/result";
import { changeAppointmentStatus, getAppointment, getCalendar, listAppointments, listOpenTimes } from "@/server/admin/appointments";
import { exportInquiries, getInquiry, listInquiries } from "@/server/admin/inquiries";
import { signInAs } from "../support/act";
import { createStaff } from "../support/staff";

const background: Promise<unknown>[] = [];
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/server", () => ({ after: (task: () => Promise<unknown>) => void background.push(task()) }));

let admin: Staff, editor: Staff, typeId: string;
beforeAll(async () => {
  [admin, editor] = await Promise.all([createStaff("admin"), createStaff("editor")]);
  typeId = (await db.select().from(appointmentTypes).limit(1))[0]!.id;
});
beforeEach(async () => {
  signInAs(admin);
  await Promise.all([db.delete(inquiries), db.delete(appointments), db.delete(appointmentAvailability), db.delete(appointmentBlockedDates), db.delete(emailMessages)]);
});

const saved = <T>(result: ActionResult<T>) => (result.ok ? result.data : expect.fail(`expected success, got: ${result.message} ${JSON.stringify(result.errors)}`));
const refused = <T>(result: ActionResult<T>) => (result.ok ? expect.fail("expected a refusal") : result);

describe("enquiries", () => {
  const add = async (values: Partial<typeof inquiries.$inferInsert> = {}) =>
    (await db.insert(inquiries).values({ name: "Maya", email: "maya@example.com", subject: "Dates", message: "When?", consentedAt: new Date(), ...values }).returning())[0]!;
  const everything = { q: "", status: "", course: "", view: "" };

  test("can be found, sorted into statuses and noted, with a history", async () => {
    const maya = await add();
    await add({ name: "Ram", email: "ram@example.com", message: "50% off?" });
    const found = async (q: string) => (await listInquiries({ ...everything, q })).rows.map(({ name }) => name);
    expect(await found("MAYA")).toEqual(["Maya"]);
    expect(await found("50%")).toEqual(["Ram"]);
    expect(await found("%")).toEqual(["Ram"]); // a percent sign is just text

    saved(await setInquiryStatusAction(maya.id, "in_progress"));
    expect((await setInquiryStatusAction(maya.id, "won")).ok).toBe(false);
    saved(await addNoteAction("inquiry", maya.id, { body: " Called back " }));
    expect(refused(await addNoteAction("inquiry", maya.id, { body: "  " })).errors.body).toBeTruthy();
    const page = await getInquiry(maya.id);
    expect(page).toMatchObject({ status: "in_progress", notes: [{ body: "Called back", author: admin.name }] });
    expect(page!.history.map(({ action }) => action)).toEqual(["inquiry.note_added", "inquiry.status_changed"]);
    expect((await listInquiries({ ...everything, status: "in_progress" })).total).toBe(1);
  });

  test("leave the list when archived, and leave no trace when erased", async () => {
    const { id } = await add();
    saved(await resendInquiryEmailAction(id, "inquiry-received"));
    saved(await addNoteAction("inquiry", id, { body: "Private" }));
    expect(refused(await eraseEntryAction("inquiry", id)).message).toMatch("Archive");
    saved(await setArchivedAction("inquiry", id, true));
    expect((await listInquiries(everything)).total).toBe(0);
    expect((await listInquiries({ ...everything, view: "archived" })).total).toBe(1);
    saved(await eraseEntryAction("inquiry", id));
    expect(await db.$count(inquiryNotes)).toBe(0);
    expect(await db.$count(emailMessages)).toBe(0);
    const log = await db.select().from(activityLogs).where(eq(activityLogs.entityId, id));
    expect(JSON.stringify(log)).not.toMatch(/maya/i);
    expect(log.map(({ action }) => action)).toContain("inquiry.deleted");
  });

  test("export as a spreadsheet that cannot run what a visitor typed", async () => {
    await add({ name: '=HYPERLINK("https://bad.example","x")', phone: "+977 1", subject: "@cmd", message: 'Two\nlines, "quoted" माया' });
    const csv = await exportInquiries(everything, admin);
    expect(csv.startsWith("\uFEFFReceived,")).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(""https://bad.example"",""x"")"`);
    expect(csv).toContain("'+977 1");
    expect(csv).toContain("'@cmd");
    expect(csv).toContain('"Two\nlines, ""quoted"" माया"');
    expect(await db.$count(activityLogs, eq(activityLogs.action, "inquiry.exported"))).toBe(1);
  });

  test("are closed to roles without access", async () => {
    const { id } = await add();
    signInAs(editor);
    for (const result of [await setInquiryStatusAction(id, "closed"), await addNoteAction("inquiry", id, { body: "x" }), await setArchivedAction("inquiry", id, true), await eraseEntryAction("inquiry", id)]) expect(refused(result).message).toMatch(/role/i);
    expect((await getInquiry(id))!.status).toBe("new");
  });
});

describe("appointments", () => {
  // Far enough ahead to be in the future whenever this runs. 9 January 2090 is a Monday.
  const at = (time: string) => new Date(`2090-01-09T${time}:00+05:45`);
  const add = async (time: string, values: Partial<typeof appointments.$inferInsert> = {}) =>
    (await db.insert(appointments).values({ typeId, startsAt: at(time), endsAt: new Date(at(time).getTime() + 30 * 60_000), name: "Maya", email: "maya@example.com", contactMethod: "email", message: "", consentedAt: new Date(), seat: 1, ...values }).returning())[0]!;
  const emails = async () => {
    await Promise.all(background.splice(0));
    return (await db.select().from(emailMessages)).map(({ template }) => template).sort();
  };

  test("are approved, told to the visitor, and cannot be decided twice", async () => {
    const { id } = await add("10:00");
    expect(saved(await changeAppointmentStatusAction(id, { status: "confirmed", message: "See you then" }))).toEqual({ emailed: true });
    expect(await emails()).toEqual(["appointment-confirmed"]);
    expect(refused(await changeAppointmentStatusAction(id, { status: "rejected", message: "" })).message).toMatch("changed in the meantime");
    expect(refused(await changeAppointmentStatusAction(id, { status: "completed", message: "" })).message).toMatch("not started");
    expect(await changeAppointmentStatus(id, { status: "completed", message: "" }, admin, at("11:00"))).toBeNull(); // no email for bookkeeping
    expect(await getAppointment(id)).toMatchObject({ status: "completed" });
  });

  test("give their time back when rejected, and cannot take it again once it is gone", async () => {
    const first = await add("10:00");
    saved(await changeAppointmentStatusAction(first.id, { status: "rejected", message: "" }));
    await add("10:15");
    expect(refused(await rescheduleAppointmentAction(first.id, { startsAt: "2090-01-09T10:00", message: "" })).message).toMatch("already uses that time");
    expect(await getAppointment(first.id)).toMatchObject({ status: "rejected" });
  });

  test("move to a free time only, in Nepal time", async () => {
    const [first] = [await add("10:00"), await add("11:00")];
    expect(refused(await rescheduleAppointmentAction(first.id, { startsAt: "2090-01-09T11:15", message: "" })).message).toMatch("already uses that time");
    expect(refused(await rescheduleAppointmentAction(first.id, { startsAt: "2020-01-09T11:15", message: "" })).errors.startsAt).toMatch("future");
    expect(refused(await rescheduleAppointmentAction(first.id, { startsAt: "2090-01-09T10:00", message: "" })).errors.startsAt).toMatch("current time");
    saved(await rescheduleAppointmentAction(first.id, { startsAt: "2090-01-09T10:15", message: "Sorry" })); // overlaps only itself
    expect((await getAppointment(first.id))!.startsAt).toEqual(at("10:15"));
    expect(await emails()).toEqual(["appointment-rescheduled"]);
  });

  test("two people moving different visitors to one time leaves one there", async () => {
    const [a, b] = [await add("10:00"), await add("11:00")];
    const results = await Promise.all([a, b].map(({ id }) => rescheduleAppointmentAction(id, { startsAt: "2090-01-09T14:00", message: "" })));
    expect(results.filter(({ ok }) => ok)).toHaveLength(1);
  });

  test("hold their time until they are settled, so they cannot be archived before", async () => {
    const { id } = await add("10:00");
    expect(refused(await setArchivedAction("appointment", id, true)).message).toMatch("still holds");
    saved(await changeAppointmentStatusAction(id, { status: "cancelled", message: "" }));
    saved(await setArchivedAction("appointment", id, true));
    expect((await changeAppointmentStatusAction(id, { status: "confirmed", message: "" })).ok).toBe(false);
  });

  test("show up in the lists and on the right day of the calendar", async () => {
    await add("00:10"); // still the day before in London
    const filters = { q: "", status: "", type: "", view: "" };
    expect((await listAppointments(filters)).total).toBe(1);
    expect((await listAppointments({ ...filters, view: "past" })).total).toBe(0);
    const { days } = await getCalendar("2090-01");
    expect(days.length % 7).toBe(0);
    expect(days.filter(({ appointments }) => appointments.length > 0).map(({ date }) => date)).toEqual(["2090-01-09"]);
    expect((await getCalendar("9999-99")).month).toMatch(/^20\d\d-\d\d$/);
  });

  test("are closed to roles without access", async () => {
    const { id } = await add("10:00");
    signInAs(editor);
    expect((await changeAppointmentStatusAction(id, { status: "confirmed", message: "" })).ok).toBe(false);
    expect((await rescheduleAppointmentAction(id, { startsAt: "2090-01-09T14:00", message: "" })).ok).toBe(false);
    expect((await saveWeeklyHoursAction([])).ok).toBe(false);
  });
});

describe("opening hours for bookings", () => {
  const window = { weekday: 1, startsAt: "10:00", endsAt: "12:00", capacity: 1 };

  test("must make sense, and replace the old week", async () => {
    expect(refused(await saveWeeklyHoursAction([{ ...window, endsAt: "09:00" }])).errors["0.endsAt"]).toMatch("after");
    expect(refused(await saveWeeklyHoursAction([window, { ...window, startsAt: "11:00", endsAt: "13:00" }])).errors["1.startsAt"]).toMatch("overlaps");
    saved(await saveWeeklyHoursAction([window, { ...window, startsAt: "13:00", endsAt: "14:00" }]));
    saved(await saveWeeklyHoursAction([window]));
    expect(await db.$count(appointmentAvailability)).toBe(1);
    expect((await listOpenTimes(30))[0]!.slots.map(({ value }) => value.slice(11))).toEqual(["10:00", "10:30", "11:00", "11:30"]);
  });

  test("closed days can be a range, but not an endless one", async () => {
    saved(await closeDatesAction({ from: "2090-01-01", to: "2090-01-03", reason: "Holiday" }));
    saved(await closeDatesAction({ from: "2090-01-03", to: "", reason: "Longer holiday" }));
    expect(await db.$count(appointmentBlockedDates)).toBe(3);
    expect((await closeDatesAction({ from: "2090-01-05", to: "2090-01-01", reason: "" })).ok).toBe(false);
    expect((await closeDatesAction({ from: "2090-01-01", to: "2099-01-01", reason: "" })).ok).toBe(false);
  });
});
