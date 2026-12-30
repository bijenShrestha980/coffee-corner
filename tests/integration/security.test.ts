import { randomInt, randomUUID } from "node:crypto";
import { inspect } from "node:util";

import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, test, vi } from "vitest";

import { GET as authGet, POST as authPost } from "@/app/api/auth/[...all]/route";
import { DELETE as deleteImage, GET as imageUses, POST as finishImage } from "@/app/api/admin/media/[id]/route";
import { GET as listImages, POST as startImage } from "@/app/api/admin/media/route";
import { GET as exportFile } from "@/app/(staff)/admin/inquiries/export/route";
import { loadStaff, type Staff } from "@/auth/staff";
import { db } from "@/db";
import { inquiries, rolePermissions, users } from "@/db/schema";
import * as recordActions from "@/features/admin/actions/records";
import * as siteActions from "@/features/admin/actions/site";
import * as staffActions from "@/features/admin/actions/staff";
import * as visitorActions from "@/features/admin/actions/visitors";
import { signInAs } from "../support/act";
import { createStaff, password } from "../support/staff";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/server", () => ({ after: () => {} }));

const origin = "http://localhost:3000";
const authRequest = (method: "GET" | "POST", path: string, body?: unknown, cookie = "") =>
  new Request(`${origin}/api/auth${path}`, {
    method,
    headers: { "Content-Type": "application/json", Origin: origin, "X-Forwarded-For": `198.51.${randomInt(255)}.${randomInt(255)}`, cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
async function sessionCookie(staff: Staff) {
  const response = await authPost(authRequest("POST", "/sign-in/email", { email: staff.email, password }));
  return response.headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ");
}

/** Arguments that pass the first checks, so that a missing permission check could not hide behind bad input. */
const id = randomUUID();
const openings: Record<string, unknown[]> = {
  saveRecordAction: ["blogPost", null, {}], removeRecordAction: ["course", id], restoreRecordAction: ["course", id], destroyRecordAction: ["course", id], moveRecordAction: ["course", id, "up"], addGalleryImagesAction: [{}],
  savePageSectionAction: ["home", "hero", {}], saveSettingsAction: ["contact", {}], sendTestEmailAction: [], describeMediaAction: [id, {}], deleteMediaAction: [id],
  inviteStaffAction: [{}], resendInvitationAction: [id], changeRoleAction: [id, "editor"], setDisabledAction: [id, true], setRolePermissionsAction: ["editor", []], changeOwnNameAction: [{ name: "Someone else" }], markReadAction: [],
  addNoteAction: ["inquiry", id, {}], setArchivedAction: ["inquiry", id, true], eraseEntryAction: ["inquiry", id], setInquiryStatusAction: [id, "read"], resendInquiryEmailAction: [id, "inquiry-received"], changeAppointmentStatusAction: [id, {}], rescheduleAppointmentAction: [id, {}], saveWeeklyHoursAction: [[]], closeDatesAction: [{}], reopenDateAction: [id],
};
const actions = Object.entries({ ...recordActions, ...siteActions, ...staffActions, ...visitorActions }) as [string, (...values: unknown[]) => Promise<{ ok: boolean; message?: string }>][];

describe("every admin action and route", () => {
  let bystander: Staff;
  beforeAll(async () => {
    bystander = await createStaff("editor");
    await db.delete(rolePermissions).where(eq(rolePermissions.roleKey, "editor"));
    bystander = (await loadStaff(bystander.id))!;
    expect(bystander.permissions.size).toBe(0);
  });

  test("is in this test, so a new one cannot be forgotten", () => {
    expect(actions.map(([name]) => name).sort()).toEqual(Object.keys(openings).sort());
  });

  test("refuses people who are not signed in", async () => {
    signInAs(null);
    for (const [name, action] of actions) expect(await action(...openings[name]!), name).toMatchObject({ ok: false, message: "Please sign in again." });
  });

  test("refuses staff without the permission, apart from their own account", async () => {
    signInAs(bystander);
    for (const [name, action] of actions.filter(([name]) => !["changeOwnNameAction", "markReadAction"].includes(name))) {
      expect(await action(...openings[name]!), name).toMatchObject({ ok: false, message: "Your role does not allow this." });
    }
  });

  test("applies to API routes and downloads as well", async () => {
    const call = (method: string) => new Request(`${origin}/api/admin/media`, { method, headers: { Origin: origin }, ...(method === "POST" && { body: "{}" }) });
    const context = { params: Promise.resolve({ id }) };
    const routes = [() => listImages(call("GET")), () => startImage(call("POST")), () => imageUses(call("GET"), context), () => finishImage(call("POST"), context), () => deleteImage(call("DELETE"), context), () => exportFile(call("GET"))];
    signInAs(null);
    expect(await Promise.all(routes.map(async (route) => (await route()).status))).toEqual(routes.map(() => 401));
    signInAs(bystander);
    expect(await Promise.all(routes.map(async (route) => (await route()).status))).toEqual(routes.map(() => 403));
    vi.restoreAllMocks();
  });
});

describe("the sign-in library", () => {
  test("only answers on the addresses this site uses", async () => {
    const staff = await createStaff("admin");
    const cookie = await sessionCookie(staff);
    const unused = [
      ["GET", "/get-session"], ["GET", "/list-sessions"], ["GET", "/list-accounts"], ["GET", "/ok"], ["GET", "/reset-password/abc"],
      ["POST", "/update-user", { name: "Renamed", image: "https://attacker.example/x.png" }], ["POST", "/verify-password", { password }], ["POST", "/change-email", { newEmail: "x@example.com" }],
      ["POST", "/delete-user", {}], ["POST", "/revoke-sessions", {}], ["POST", "/sign-up/email", { name: "x", email: "x@example.com", password }], ["POST", "/sign-in/social", { provider: "google" }], ["POST", "/send-verification-email", { email: staff.email }],
      ["POST", "/update-user/", { name: "Renamed" }], ["POST", "//update-user", { name: "Renamed" }], ["POST", "/x/../update-user", { name: "Renamed" }], ["POST", "/%75pdate-user", { name: "Renamed" }],
    ] as const;
    for (const [method, path, body] of unused) {
      const response = await (method === "GET" ? authGet : authPost)(authRequest(method, path, body, cookie));
      expect(response.status, path).toBe(404);
    }
    const [row] = await db.select().from(users).where(eq(users.id, staff.id));
    expect(row).toMatchObject({ name: staff.name, image: null });
  });

  test("refuses passwords that are easy to guess", async () => {
    const staff = await createStaff("admin");
    const cookie = await sessionCookie(staff);
    for (const newPassword of ["123456789012", "aaaaaaaaaaaaaa", "Password12345", "coffeecorner33", "qwertyuiop123", "barista2026barista"]) {
      const response = await authPost(authRequest("POST", "/change-password", { currentPassword: password, newPassword }, cookie));
      expect(response.status, newPassword).toBe(400);
      expect(await response.json()).toMatchObject({ code: "PASSWORD_TOO_COMMON" });
    }
    const response = await authPost(authRequest("POST", "/change-password", { currentPassword: password, newPassword: "nine calm teapots" }, cookie));
    expect(response.status).toBe(200);
  });
});

test("on an https address the session cookie is only sent encrypted, and browsers are told to stay on https", async () => {
  const staff = await createStaff("admin");
  vi.stubEnv("BETTER_AUTH_URL", "https://school.example");
  vi.resetModules();
  const [{ auth }, { default: config }] = await Promise.all([import("@/auth"), import("../../next.config")]);
  const response = await auth.handler(
    new Request("https://school.example/api/auth/sign-in/email", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://school.example", "X-Forwarded-For": "198.51.100.7" }, body: JSON.stringify({ email: staff.email, password }) }),
  );
  const cookie = response.headers.getSetCookie().find((value) => value.includes("session_token"))!;
  expect(cookie).toMatch(/^__Secure-coffee-corner/);
  expect(cookie).toMatch(/; Secure/i);
  expect(cookie).toMatch(/; HttpOnly/i);
  const headers = (await config.headers!()).flatMap((rule) => rule.headers);
  expect(headers).toContainEqual({ key: "Strict-Transport-Security", value: "max-age=31536000" });
  expect(headers.find(({ key }) => key === "Content-Security-Policy")!.value).toContain("upgrade-insecure-requests");
  vi.unstubAllEnvs();
});

test("database errors do not carry people's details into the log", async () => {
  const secret = "ram.private@example.com";
  const failures = await Promise.all([
    db.insert(inquiries).values({ name: secret, email: secret, subject: secret, message: secret, consentedAt: new Date(), courseId: randomUUID() }).catch((error: unknown) => error),
    db.insert(users).values([{ name: "a", email: secret }, { name: "b", email: secret }]).catch((error: unknown) => error),
    db.transaction((tx) => tx.insert(users).values([{ name: "a", email: secret }, { name: "b", email: secret }])).catch((error: unknown) => error),
  ]);
  for (const error of failures) {
    expect(error).toBeInstanceOf(Error);
    // What console.error and the hosting log would show, hidden properties included.
    expect(inspect(error, { depth: 10, showHidden: true })).not.toContain(secret);
    expect((error as { cause: { code: string } }).cause.code).toMatch(/^23/);
  }
});
