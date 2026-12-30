import { eq, sql } from "drizzle-orm";
import { beforeAll, describe, expect, test, vi } from "vitest";

import { db } from "@/db";
import { activityLogs, appointments, appointmentTypes, pageSections, rateLimits, websiteSettings } from "@/db/schema";
import { homeDefaults } from "@/features/home/defaults";
import { getPageContent } from "@/server/content/pages";
import { consumeRateLimit } from "@/server/rate-limit";
import { getSettings, saveSettings } from "@/server/settings";
import { createStaff } from "../support/staff";

describe("appointments", () => {
  let typeId: string;
  beforeAll(async () => {
    const [type] = await db.insert(appointmentTypes).values({ name: "Visit" }).returning();
    typeId = type!.id;
  });
  const book = (start: string, end: string, extra: Partial<typeof appointments.$inferInsert> = {}) =>
    db
      .insert(appointments)
      .values({ typeId, name: "Visitor", email: "v@example.com", startsAt: new Date(start), endsAt: new Date(end), consentedAt: new Date(), ...extra })
      .returning();

  test("only one of many simultaneous bookings gets the slot", async () => {
    const results = await Promise.allSettled(Array.from({ length: 12 }, () => book("2027-01-10T04:15Z", "2027-01-10T04:45Z")));
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    const failure = results.find((result) => result.status === "rejected") as PromiseRejectedResult;
    expect(failure.reason.cause.constraint).toBe("appointments_no_overlap");
  });

  test("rejects partial overlaps, but allows the next slot, another seat, and a cancelled slot", async () => {
    const [first] = await book("2027-01-11T04:15Z", "2027-01-11T04:45Z");
    await expect(book("2027-01-11T04:30Z", "2027-01-11T05:00Z")).rejects.toThrow();
    await book("2027-01-11T04:45Z", "2027-01-11T05:15Z");
    await book("2027-01-11T04:15Z", "2027-01-11T04:45Z", { seat: 2 });
    await db.update(appointments).set({ status: "cancelled" }).where(eq(appointments.id, first!.id));
    await book("2027-01-11T04:15Z", "2027-01-11T04:45Z");
    // Bringing the cancelled one back would clash.
    await expect(db.update(appointments).set({ status: "confirmed" }).where(eq(appointments.id, first!.id))).rejects.toThrow();
  });
});

describe("rate limits", () => {
  test("hold under simultaneous requests, and store no personal data", async () => {
    const results = await Promise.all(Array.from({ length: 20 }, () => consumeRateLimit("form", "a@example.com", { max: 5, windowSeconds: 60 })));
    expect(results.filter((result) => result.allowed)).toHaveLength(5);
    expect(JSON.stringify(await db.select().from(rateLimits))).not.toContain("example.com");
  });

  test("start again after the window", async () => {
    const rule = { max: 1, windowSeconds: 60 };
    await consumeRateLimit("window", "x", rule);
    expect(await consumeRateLimit("window", "x", rule)).toMatchObject({ allowed: false });
    await db.update(rateLimits).set({ resetsAt: sql`now() - interval '1 second'` });
    expect(await consumeRateLimit("window", "x", rule)).toMatchObject({ allowed: true });
  });
});

test("activity history cannot be edited", async () => {
  await db.insert(activityLogs).values({ action: "test.event" });
  await expect(db.update(activityLogs).set({ action: "test.changed" })).rejects.toThrow();
});

describe("site content", () => {
  test("comes from the database, hides hidden sections and survives broken data", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await getPageContent("home")).toEqual(homeDefaults);
    await db.update(pageSections).set({ content: { ...homeDefaults.hero, title: "New title" } }).where(eq(pageSections.section, "hero"));
    await db.update(pageSections).set({ isVisible: false }).where(eq(pageSections.section, "studio"));
    await db.update(pageSections).set({ content: { ...homeDefaults.closing, primary: { label: "x", href: "javascript:alert(1)" } } }).where(eq(pageSections.section, "closing"));
    const content = await getPageContent("home");
    expect(content.hero?.title).toBe("New title");
    expect(content.studio).toBeNull();
    expect(content.closing).toEqual(homeDefaults.closing);
  });

  test("settings have defaults, and saving records who changed them", async () => {
    expect((await getSettings("contact")).address).toBe("Chabahil, Kathmandu, Nepal");
    const staff = await createStaff("admin");
    await saveSettings("contact", { phone: "+977 1 0000000" }, staff.id);
    expect((await getSettings("contact")).phone).toBe("+977 1 0000000");
    const [row] = await db.select().from(websiteSettings);
    expect(row?.updatedBy).toBe(staff.id);
    await expect(saveSettings("contact", { social: [{ label: "Bad", href: "javascript:alert(1)" }] }, staff.id)).rejects.toThrow();
  });
});
