import { randomInt } from "node:crypto";

import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import { db } from "@/db";
import { appointmentAvailability, appointmentBlockedDates, appointments, appointmentTypes, courses, emailMessages, inquiries, notifications, rateLimits, websiteSettings } from "@/db/schema";
import { bookAppointment } from "@/features/booking/actions";
import { sendInquiry } from "@/features/contact/actions";
import { type FormState, idle } from "@/features/form-state";
import { greeting } from "@/emails/greeting";
import { env } from "@/env";
import { announceAppointment, getOpenDays, requestAppointment } from "@/server/appointments";
import { cleanRichText } from "@/server/rich-text";
import { zonedDate, zonedMoment } from "@/server/time-zone";
import { createStaff } from "../support/staff";

let address = "203.0.113.1";
const background: Promise<unknown>[] = [];
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": address }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/server", () => ({ after: (task: () => Promise<unknown>) => void background.push(task()) }));

beforeEach(() => {
  address = `203.0.${randomInt(255)}.${randomInt(255)}`;
});

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};
const failure = (state: FormState) => (state.status === "error" ? state : expect.fail(`expected an error, got ${state.status}`));

describe("enquiries", () => {
  const valid = { name: "Maya Example", email: "Maya@Example.com", phone: "", courseId: "", subject: "Dates", message: "When does the next course start?", consent: "on" };

  test("are saved, then both sides are emailed and staff are told", async () => {
    const admin = await createStaff("admin");
    const [course] = await db.select().from(courses).limit(1);
    expect(await sendInquiry(idle, form({ ...valid, courseId: course!.id }))).toEqual({ status: "done" });
    const [saved] = await db.select().from(inquiries).where(eq(inquiries.email, "maya@example.com"));
    expect(saved).toMatchObject({ status: "new", courseId: course!.id, phone: null });
    expect(saved!.consentedAt).toBeInstanceOf(Date);

    await Promise.all(background);
    const emails = await db.select().from(emailMessages).where(eq(emailMessages.entityId, saved!.id));
    expect(emails.map(({ template, recipient, status }) => [template, recipient, status]).sort()).toEqual([
      ["inquiry-received", "maya@example.com", "sent"],
      ["inquiry-staff", "33coffeecorner@gmail.com", "sent"],
    ]);
    expect(await db.select().from(notifications).where(eq(notifications.userId, admin.id))).toHaveLength(1);
  });

  test("say what is wrong and keep what was typed", async () => {
    const state = failure(await sendInquiry(idle, form({ ...valid, email: "not-an-email", phone: "call me", message: "hi", consent: "" })));
    expect(Object.keys(state.errors).sort()).toEqual(["consent", "email", "message", "phone"]);
    expect(state.values.name).toBe("Maya Example");
  });

  test("from robots and floods are refused", async () => {
    const before = await db.$count(inquiries);
    failure(await sendInquiry(idle, form({ ...valid, website: "https://spam.example" })));
    expect(await db.$count(inquiries)).toBe(before);

    const results = [];
    for (let i = 0; i < 6; i++) results.push((await sendInquiry(idle, form({ ...valid, email: `flood${i}@example.com` }))).status);
    expect(results.filter((status) => status === "done").length).toBeLessThanOrEqual(5);
    expect(results.at(-1)).toBe("error");
  });

  test("are refused when the spam check fails or cannot be reached", async () => {
    env.TURNSTILE_SECRET_KEY = "secret";
    const check = vi.fn<typeof fetch>();
    vi.stubGlobal("fetch", check);
    const before = await db.$count(inquiries);
    check.mockResolvedValueOnce(Response.json({ success: false }));
    expect(failure(await sendInquiry(idle, form(valid))).message).toMatch(/confirm that you are a person/);
    check.mockRejectedValueOnce(new Error("offline"));
    failure(await sendInquiry(idle, form(valid)));
    expect(await db.$count(inquiries)).toBe(before);
    check.mockResolvedValueOnce(Response.json({ success: true }));
    expect(await sendInquiry(idle, form({ ...valid, email: "checked@example.com", "cf-turnstile-response": "token" }))).toEqual({ status: "done" });
    expect(JSON.parse(String(check.mock.calls[2]![1]?.body))).toMatchObject({ secret: "secret", response: "token", remoteip: address });
    vi.unstubAllGlobals();
    delete env.TURNSTILE_SECRET_KEY;
  });

  test("cannot be used to put an advert in the greeting", () => {
    expect(greeting("Maya O'Neil")).toBe("Hello Maya O'Neil,");
    expect(greeting("माया")).toBe("Hello माया,");
    expect(greeting("Win at casino.example")).toBe("Hello,");
  });
});

describe("booking", () => {
  // Sunday 3 January 2027, 08:00 in Nepal.
  const now = new Date("2027-01-03T02:15:00Z");
  const visitor = { name: "Visitor", phone: null, contactMethod: "email" as const, message: "", consent: "on" as const };
  let typeId: string;

  beforeAll(async () => {
    typeId = (await db.select().from(appointmentTypes).limit(1))[0]!.id;
  });
  beforeEach(async () => {
    await Promise.all([db.delete(appointments), db.delete(appointmentBlockedDates), db.delete(rateLimits), db.delete(websiteSettings)]);
    await db.delete(appointmentAvailability);
    await db.insert(appointmentAvailability).values({ weekday: 1, startsAt: "10:00", endsAt: "11:45", capacity: 1 });
  });
  const labels = async (minutes = 30) => (await getOpenDays(minutes, now)).map((day) => [day.date, day.slots.map(({ label }) => label)]);

  test("offers whole slots inside opening hours, in Nepal time, up to the limit", async () => {
    const days = await labels();
    expect(days[0]).toEqual(["2027-01-04", ["10:00 am", "10:30 am", "11:00 am"]]);
    expect(days.map(([date]) => date)).toEqual(["2027-01-04", "2027-01-11", "2027-01-18", "2027-01-25", "2027-02-01"]);
    expect((await getOpenDays(30, now))[0]!.slots[0]!.startsAt).toBe("2027-01-04T04:15:00.000Z");
  });

  test("respects closed days and minimum notice", async () => {
    await db.insert(appointmentBlockedDates).values({ date: "2027-01-11", reason: "Holiday" });
    await db.insert(websiteSettings).values({ key: "appointments", value: { minNoticeHours: 27 } });
    const days = await labels();
    expect(days[0]).toEqual(["2027-01-04", ["11:00 am"]]);
    expect(days.map(([date]) => date)).not.toContain("2027-01-11");
  });

  test("a booked time disappears, also for longer appointments that would overlap it", async () => {
    await requestAppointment({ ...visitor, email: "a@example.com", typeId, startsAt: new Date("2027-01-04T04:45Z") }, now);
    expect((await labels())[0]![1]).toEqual(["10:00 am", "11:00 am"]);
    expect((await labels(60))[0]![0]).toBe("2027-01-11");
  });

  test("many visitors asking for the last places at once never overfill it", async () => {
    await db.update(appointmentAvailability).set({ capacity: 3 });
    const results = await Promise.allSettled(Array.from({ length: 10 }, (_, i) => requestAppointment({ ...visitor, email: `v${i}@example.com`, typeId, startsAt: new Date("2027-01-04T04:15Z") }, now)));
    const refused = results.filter((result) => result.status === "rejected");
    expect(refused).toHaveLength(7);
    for (const { reason } of refused) expect(reason).toMatchObject({ code: "conflict" });
    const seats = await db.select({ seat: appointments.seat }).from(appointments);
    expect(seats.map(({ seat }) => seat).sort()).toEqual([1, 2, 3]);
  });

  test("refuses times that were never offered, and a fourth upcoming appointment", async () => {
    const book = (startsAt: string) => requestAppointment({ ...visitor, email: "keen@example.com", typeId, startsAt: new Date(startsAt) }, now);
    for (const wrong of ["2027-01-04T04:20Z", "2027-01-05T04:15Z", "2027-01-04T18:00Z", "2020-01-06T04:15Z"]) await expect(book(wrong)).rejects.toMatchObject({ code: "conflict" });
    for (const time of ["2027-01-04T04:15Z", "2027-01-11T04:15Z", "2027-01-18T04:15Z"]) await book(time);
    await expect(book("2027-01-25T04:15Z")).rejects.toThrow(/already have 3/);
  });

  test("is a request until staff confirm it, unless automatic confirmation is on", async () => {
    const book = (email: string, startsAt: string) => requestAppointment({ ...visitor, email, typeId, startsAt: new Date(startsAt) }, now);
    const first = await book("one@example.com", "2027-01-04T04:15Z");
    expect(first.status).toBe("pending");
    await db.insert(websiteSettings).values({ key: "appointments", value: { autoConfirm: true } });
    const second = await book("two@example.com", "2027-01-04T04:45Z");
    expect(second.status).toBe("confirmed");
    await Promise.all([announceAppointment(first.id), announceAppointment(second.id)]);
    const subjects = Object.fromEntries((await db.select().from(emailMessages)).map(({ recipient, subject }) => [recipient, subject]));
    expect(subjects["one@example.com"]).toBe("We have your appointment request");
    expect(subjects["two@example.com"]).toBe("Your appointment is confirmed");
  });

  test("needs a phone number when the visitor wants a call", async () => {
    const values = { typeId, startsAt: "2027-01-04T04:15:00.000Z", name: "V", email: "v@example.com", phone: "", contactMethod: "phone", message: "", consent: "on" };
    expect(failure(await bookAppointment(idle, form(values))).errors).toHaveProperty("phone");
  });
});

test("time zones: Nepal, and a zone that changes its clocks", () => {
  expect(zonedMoment("2027-01-04", "10:00", "Asia/Kathmandu").toISOString()).toBe("2027-01-04T04:15:00.000Z");
  expect(zonedMoment("2027-03-28", "10:00", "Europe/London").toISOString()).toBe("2027-03-28T09:00:00.000Z");
  expect(zonedDate(new Date("2027-01-03T18:30Z"), "Asia/Kathmandu")).toBe("2027-01-04");
});

test("rich text keeps formatting and drops everything dangerous", () => {
  const dirty = `<h2 onclick="x()" style="color:red">Title</h2><script>alert(1)</script><p>Hi <a href="javascript:alert(1)">bad</a> <a href="https://example.com">good</a> <a href="/contact">local</a></p><img src="https://tracker.example/x.png"><img src="/images/mug.webp" onerror="alert(1)" alt="Mug"><iframe src="https://example.com"></iframe>`;
  expect(cleanRichText(dirty)).toBe(
    `<h2>Title</h2><p>Hi <a>bad</a> <a href="https://example.com" rel="noopener noreferrer" target="_blank">good</a> <a href="/contact">local</a></p><img src="/images/mug.webp" alt="Mug" loading="lazy" />`,
  );
});
