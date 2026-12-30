import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { auth } from "@/auth";
import { loadStaff, requirePermission } from "@/auth/staff";
import { db } from "@/db";
import { rolePermissions, sessions, userRoles, users } from "@/db/schema";
import { seedEssentials } from "@/db/seed";
import { changeStaffRole, inviteStaff, listRoleGrants, listStaff, resendInvitation, setRolePermissions, setStaffDisabled } from "@/server/staff";
import { createStaff } from "../support/staff";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

beforeEach(async () => {
  await db.delete(users);
});

describe("permissions", () => {
  test("each role holds exactly what the plan says", async () => {
    const [superAdmin, admin, editor] = await Promise.all([createStaff("super_admin"), createStaff("admin"), createStaff("editor")]);
    expect([...editor.permissions].sort()).toEqual(["blog.manage", "gallery.manage", "media.manage", "news.manage"]);
    for (const denied of ["users.manage", "activity.view", "system.manage"]) {
      expect(admin.permissions.has(denied)).toBe(false);
      expect(superAdmin.permissions.has(denied)).toBe(true);
    }
    expect(admin.permissions.has("inquiries.manage")).toBe(true);
    expect(superAdmin.permissions.size).toBe(13);
  });

  test("are checked for the signed-in person on the server", async () => {
    const editor = await createStaff("editor");
    const getSession = vi.spyOn(auth.api, "getSession");
    getSession.mockResolvedValue(null as never);
    await expect(requirePermission("blog.manage")).rejects.toMatchObject({ code: "unauthenticated" });
    getSession.mockResolvedValue({ user: { id: editor.id } } as never);
    await expect(requirePermission("blog.manage")).resolves.toMatchObject({ id: editor.id });
    await expect(requirePermission("inquiries.manage")).rejects.toMatchObject({ code: "forbidden" });
    getSession.mockRestore();
  });

  test("an account without a role is not staff", async () => {
    const editor = await createStaff("editor");
    await db.delete(userRoles).where(eq(userRoles.userId, editor.id));
    expect(await loadStaff(editor.id)).toBeNull();
  });

  test("running the seed again keeps changes staff have made", async () => {
    await db.delete(rolePermissions).where(eq(rolePermissions.permissionKey, "news.manage"));
    await seedEssentials(db);
    const roles = await db.select({ role: rolePermissions.roleKey }).from(rolePermissions).where(eq(rolePermissions.permissionKey, "news.manage"));
    expect(roles).toEqual([{ role: "super_admin" }]);
    await db.insert(rolePermissions).values(["admin", "editor"].map((roleKey) => ({ roleKey, permissionKey: "news.manage" })));
  });
});

describe("managing staff", () => {
  test("is refused without the permission", async () => {
    const [admin, editor] = await Promise.all([createStaff("admin"), createStaff("editor")]);
    await expect(inviteStaff(admin, { name: "Friend", email: "friend@example.com", role: "super_admin" })).rejects.toMatchObject({ code: "forbidden" });
    await expect(changeStaffRole(admin, editor.id, "admin")).rejects.toMatchObject({ code: "forbidden" });
    await expect(setStaffDisabled(editor, admin.id, true)).rejects.toMatchObject({ code: "forbidden" });
  });

  test("never lets someone give more access than they have", async () => {
    const admin = await createStaff("admin");
    const promoted = { ...admin, permissions: new Set([...admin.permissions, "users.manage"]) };
    await expect(inviteStaff(promoted, { name: "Friend", email: "friend@example.com", role: "super_admin" })).rejects.toMatchObject({ code: "forbidden" });
    await expect(inviteStaff(promoted, { name: "Friend", email: "friend@example.com", role: "editor" })).resolves.toMatchObject({ emailSent: true });
  });

  test("nobody can change their own access", async () => {
    const owner = await createStaff("super_admin");
    await expect(changeStaffRole(owner, owner.id, "editor")).rejects.toMatchObject({ code: "forbidden" });
    await expect(setStaffDisabled(owner, owner.id, true)).rejects.toMatchObject({ code: "forbidden" });
  });

  test("disabling ends the person's sessions at once", async () => {
    const [owner, editor] = await Promise.all([createStaff("super_admin"), createStaff("editor")]);
    await db.insert(sessions).values({ userId: editor.id, token: "token", expiresAt: new Date(Date.now() + 1e6) });
    await setStaffDisabled(owner, editor.id, true);
    expect(await db.select().from(sessions).where(eq(sessions.userId, editor.id))).toEqual([]);
    expect(await loadStaff(editor.id)).toBeNull();
  });

  test("two Super Admins removing each other at the same moment leaves one", async () => {
    const [first, second] = await Promise.all([createStaff("super_admin"), createStaff("super_admin")]);
    const results = await Promise.allSettled([changeStaffRole(first, second.id, "editor"), setStaffDisabled(second, first.id, true)]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
  });

  test("an address can only be invited once", async () => {
    await inviteStaff("console", { name: "One", email: "same@example.com", role: "editor" });
    await expect(inviteStaff("console", { name: "Two", email: "SAME@example.com", role: "admin" })).rejects.toMatchObject({ code: "conflict" });
  });

  test("cannot reach upwards: a manager of staff leaves Super Admins alone", async () => {
    const [owner, admin] = await Promise.all([createStaff("super_admin"), createStaff("admin")]);
    const manager = { ...admin, permissions: new Set([...admin.permissions, "users.manage"]) };
    await expect(changeStaffRole(manager, owner.id, "editor")).rejects.toMatchObject({ code: "forbidden" });
    await expect(setStaffDisabled(manager, owner.id, true)).rejects.toMatchObject({ code: "forbidden" });
    await expect(setRolePermissions(manager, "admin", [])).rejects.toMatchObject({ code: "forbidden" }); // own role
    await expect(setRolePermissions(manager, "editor", ["system.manage"])).rejects.toMatchObject({ code: "forbidden" }); // more than they have
  });

  test("changing what a role may do applies to everyone who has it", async () => {
    const [owner, editor] = await Promise.all([createStaff("super_admin"), createStaff("editor")]);
    const before = (await listRoleGrants()).editor as Parameters<typeof setRolePermissions>[2];
    await setRolePermissions(owner, "editor", ["blog.manage", "courses.manage"]);
    expect([...(await loadStaff(editor.id))!.permissions].sort()).toEqual(["blog.manage", "courses.manage"]);
    await expect(setRolePermissions(owner, "super_admin", ["blog.manage"])).rejects.toMatchObject({ code: "forbidden" });
    await setRolePermissions(owner, "editor", before);
    expect(((await listRoleGrants()).editor ?? []).sort()).toEqual([...before].sort());
  });

  test("an invitation can be sent again until it is used", async () => {
    const owner = await createStaff("super_admin");
    const { id, url } = await inviteStaff(owner, { name: "Late", email: "late@example.com", role: "editor" });
    const again = await resendInvitation(owner, id);
    expect(again).toMatchObject({ emailSent: true });
    expect(again.url).not.toBe(url);
    expect((await listStaff()).find((person) => person.id === id)).toMatchObject({ hasPassword: false, role: "editor", lastSignIn: null });
    await db.update(users).set({ emailVerified: true }).where(eq(users.id, id));
    await expect(resendInvitation(owner, id)).rejects.toMatchObject({ code: "conflict" });
  });
});
