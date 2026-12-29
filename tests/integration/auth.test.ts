import { randomInt } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { and, eq } from "drizzle-orm";
import { describe, expect, test, vi } from "vitest";

import { auth } from "@/auth";
import { db } from "@/db";
import { activityLogs, sessions, users, verifications } from "@/db/schema";
import { env } from "@/env";
import { inviteStaff } from "@/server/staff";
import { createStaff, password } from "../support/staff";

const address = () => `203.0.${randomInt(255)}.${randomInt(255)}`;

function post(route: string, body: unknown, headers: Record<string, string> = {}) {
  return auth.handler(
    new Request(`http://localhost:3000/api/auth${route}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000", "X-Forwarded-For": address(), ...headers },
      body: JSON.stringify(body),
    }),
  );
}
const signIn = (email: string, secret = password) => post("/sign-in/email", { email, password: secret });
const cookieOf = (response: Response) => response.headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ");
const sessionFor = (cookie: string) => auth.api.getSession({ headers: new Headers({ cookie }) });

async function emailsTo(recipient: string) {
  const folder = path.join(env.LOCAL_DATA_DIR, "emails");
  const files = (await readdir(folder).catch(() => [])).filter((file) => file.endsWith(".json"));
  const emails = await Promise.all(files.map(async (file) => JSON.parse(await readFile(path.join(folder, file), "utf8")) as { to: string; subject: string; text: string }));
  return emails.filter((email) => email.to === recipient);
}

describe("signing in", () => {
  test("gives a protected session cookie that signing out ends", async () => {
    const staff = await createStaff("editor");
    const response = await signIn(staff.email);
    expect(response.status).toBe(200);
    const cookie = response.headers.getSetCookie().find((value) => value.includes("session_token"))!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);

    expect((await sessionFor(cookieOf(response)))?.user.id).toBe(staff.id);
    await post("/sign-out", {}, { cookie: cookieOf(response) });
    expect(await sessionFor(cookieOf(response))).toBeNull();
  });

  test("answers the same for a wrong password and an unknown address, and records the failure without the address", async () => {
    const staff = await createStaff("admin");
    const [wrong, unknown] = await Promise.all([signIn(staff.email, "not the password"), signIn("nobody@example.com")]);
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(await wrong.text()).toBe(await unknown.text());

    const failures = await db.select().from(activityLogs).where(eq(activityLogs.action, "auth.sign_in_failed"));
    expect(failures.some((entry) => entry.entityId === staff.id)).toBe(true);
    expect(JSON.stringify(failures)).not.toMatch(/nobody@example\.com|not the password/);
  });

  test("nobody can create their own account", async () => {
    const response = await post("/sign-up/email", { name: "Visitor", email: "visitor@example.com", password });
    expect(response.ok).toBe(false);
    expect(await db.select().from(users).where(eq(users.email, "visitor@example.com"))).toEqual([]);
  });

  test("refuses disabled accounts", async () => {
    const staff = await createStaff("editor");
    await db.update(users).set({ disabledAt: new Date() }).where(eq(users.id, staff.id));
    expect((await signIn(staff.email)).ok).toBe(false);
    expect(await db.select().from(sessions).where(eq(sessions.userId, staff.id))).toEqual([]);
  });

  test("asks for a confirmed email and sends the link", async () => {
    const staff = await createStaff("editor", { emailVerified: false });
    expect((await signIn(staff.email)).status).toBe(403);
    const email = await vi.waitFor(async () => (await emailsTo(staff.email))[0] ?? Promise.reject(new Error("no email yet")));
    const link = email.text.match(/http\S+verify-email\S+/)![0];
    const opened = await auth.handler(new Request(link, { headers: { "X-Forwarded-For": address() } }));
    expect(opened.headers.get("location")).toContain("/login?verified=1");
    expect((await signIn(staff.email)).status).toBe(200);
  });

  test("locks out guessing against one account, even from many addresses", async () => {
    const staff = await createStaff("admin");
    for (let i = 0; i < 10; i++) expect((await signIn(staff.email, `guess number ${i}`)).status).toBe(401);
    expect((await signIn(staff.email)).status).toBe(429);
    expect((await signIn((await createStaff("admin")).email)).status).toBe(200);
  });

  test("limits attempts from one address", async () => {
    const headers = { "X-Forwarded-For": address() };
    const statuses = [];
    for (let i = 0; i < 12; i++) statuses.push((await post("/sign-in/email", { email: `person${i}@example.com`, password }, headers)).status);
    expect(statuses.slice(0, 10)).toEqual(Array(10).fill(401));
    expect(statuses.slice(10)).toEqual([429, 429]);
  });

  test("refuses requests from other websites", async () => {
    const staff = await createStaff("editor");
    const cookie = cookieOf(await signIn(staff.email));
    const response = await post("/sign-out", {}, { cookie, Origin: "https://attacker.example" });
    expect(response.status).toBe(403);
    expect(await sessionFor(cookie)).not.toBeNull();
  });
});

describe("resetting a password", () => {
  test("works once, ends every session and stores no usable token", async () => {
    const staff = await createStaff("editor");
    const cookie = cookieOf(await signIn(staff.email));
    expect((await post("/request-password-reset", { email: staff.email })).status).toBe(200);
    const email = await vi.waitFor(async () => (await emailsTo(staff.email))[0] ?? Promise.reject(new Error("no email yet")));
    const token = email.text.match(/token=(\w+)/)![1]!;
    expect(JSON.stringify(await db.select().from(verifications))).not.toContain(token);

    expect((await post("/reset-password", { token, newPassword: "short" })).status).toBe(400);
    expect((await post("/reset-password", { token, newPassword: "a brand new password" })).status).toBe(200);
    expect(await sessionFor(cookie)).toBeNull();
    expect((await signIn(staff.email)).status).toBe(401);
    expect((await signIn(staff.email, "a brand new password")).status).toBe(200);
    expect((await post("/reset-password", { token, newPassword: "another new password" })).status).toBe(400);
  });

  test("does not reveal whether an address has an account", async () => {
    const staff = await createStaff("editor");
    const [known, unknown] = await Promise.all([staff.email, "nobody2@example.com"].map((email) => post("/request-password-reset", { email })));
    expect(known!.status).toBe(200);
    expect(await known!.text()).toBe(await unknown!.text());
  });

  test("the invitation link sets the first password and confirms the email", async () => {
    const { id, url, emailSent } = await inviteStaff("console", { name: "New Person", email: "New.Person@Example.com", role: "super_admin" });
    expect(emailSent).toBe(true);
    const token = new URL(url).searchParams.get("token");
    expect((await post("/reset-password", { token, newPassword: password })).status).toBe(200);
    expect((await signIn("new.person@example.com")).status).toBe(200);
    const logged = await db.select().from(activityLogs).where(and(eq(activityLogs.entityId, id), eq(activityLogs.action, "auth.signed_in")));
    expect(logged).toHaveLength(1);
  });
});
