"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { allPermissions, allRoles } from "@/auth/permissions";
import { db } from "@/db";
import { users } from "@/db/schema";
import { parseInput, readId, staffAction } from "@/server/admin/action";
import { markNotificationsRead } from "@/server/admin/overview";
import { logActivity } from "@/server/activity";
import { enforceRateLimit } from "@/server/rate-limit";
import { changeStaffRole, inviteStaff, newStaff, resendInvitation, setRolePermissions, setStaffDisabled } from "@/server/staff";

const refreshUsers = () => revalidatePath("/admin/users", "layout");

/** The link is returned only when the email failed, so that it can be passed on by hand. */
export async function inviteStaffAction(input: unknown) {
  return staffAction("users.manage", async (staff) => {
    await enforceRateLimit("invite", staff.id, { max: 20, windowSeconds: 3600 });
    const { url, emailSent } = await inviteStaff(staff, parseInput(newStaff, input));
    refreshUsers();
    return { link: emailSent ? null : url };
  });
}

export async function resendInvitationAction(userId: unknown) {
  return staffAction("users.manage", async (staff) => {
    await enforceRateLimit("invite", staff.id, { max: 20, windowSeconds: 3600 });
    const { url, emailSent } = await resendInvitation(staff, readId(userId));
    return { link: emailSent ? null : url };
  });
}

export async function changeRoleAction(userId: unknown, role: unknown) {
  return staffAction("users.manage", async (staff) => {
    await changeStaffRole(staff, readId(userId), parseInput(z.enum(allRoles, "Choose a role."), role));
    refreshUsers();
  });
}

export async function setDisabledAction(userId: unknown, disabled: unknown) {
  return staffAction("users.manage", async (staff) => {
    await setStaffDisabled(staff, readId(userId), disabled === true);
    refreshUsers();
  });
}

export async function setRolePermissionsAction(role: unknown, permissions: unknown) {
  return staffAction("users.manage", async (staff) => {
    await setRolePermissions(staff, parseInput(z.enum(allRoles), role), parseInput(z.array(z.enum(allPermissions as [string, ...string[]])).max(100), permissions) as typeof allPermissions);
    refreshUsers();
  });
}

/** A person's own name, which is also shown on the articles they write. */
export async function changeOwnNameAction(input: unknown) {
  return staffAction(null, async (staff) => {
    const { name } = parseInput(z.object({ name: z.string().trim().min(1, "Enter your name.").max(100, "Use at most 100 characters.") }), input);
    await db.transaction(async (tx) => {
      await tx.update(users).set({ name }).where(eq(users.id, staff.id));
      await logActivity({ actorId: staff.id, action: "auth.name_changed", entity: { type: "user", id: staff.id } }, tx);
    });
    revalidatePath("/", "layout");
  });
}

/** Marks the notices about one page as read, or all of them. */
export async function markReadAction(href?: unknown) {
  return staffAction(null, async (staff) => {
    const changed = await markNotificationsRead(staff.id, typeof href === "string" ? href : undefined);
    if (changed > 0) revalidatePath("/admin", "layout");
  });
}
