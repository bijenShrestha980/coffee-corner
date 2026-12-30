import "server-only";

import { and, asc, eq, inArray, isNull, max, sql } from "drizzle-orm";
import { z } from "zod";

import { auth } from "@/auth";
import { allRoles, type Permission, type Role, roleCatalogue } from "@/auth/permissions";
import type { Staff } from "@/auth/staff";
import { db, type Transaction } from "@/db";
import { activityLogs, rolePermissions, sessions, userRoles, users } from "@/db/schema";
import { staffInviteEmail } from "@/emails/account";
import { env } from "@/env";
import { logActivity } from "./activity";
import { sendEmail } from "./email";
import { getEmailBrand } from "./email/brand";
import { AppError } from "./errors";

const inviteDays = 3;

export const newStaff = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(100, "Use at most 100 characters."),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter an email address like name@example.com.")),
  role: z.enum(allRoles, "Choose a role."),
});

/** Who is acting. "console" is the pnpm admin:create command, run by someone who already controls the server. */
type Actor = Staff | "console";
const actorId = (actor: Actor) => (actor === "console" ? null : actor.id);

function assertCanManageUsers(actor: Actor) {
  if (actor !== "console" && !actor.permissions.has("users.manage")) throw new AppError("forbidden", "Your role does not allow this.");
}

/** Nobody can hand out a role that can do more than they can. */
async function assertMayGrant(tx: Transaction, actor: Actor, role: Role) {
  if (actor === "console") return;
  const granted = await tx.select({ key: rolePermissions.permissionKey }).from(rolePermissions).where(eq(rolePermissions.roleKey, role));
  if (granted.some(({ key }) => !actor.permissions.has(key))) throw new AppError("forbidden", "You cannot give a role with more access than your own.");
}

/** Nor may they change an account that can do more than they can. */
async function assertMayManage(tx: Transaction, actor: Staff, userId: string) {
  const held = await tx
    .select({ key: rolePermissions.permissionKey })
    .from(userRoles)
    .innerJoin(rolePermissions, eq(rolePermissions.roleKey, userRoles.roleKey))
    .where(eq(userRoles.userId, userId));
  if (held.some(({ key }) => !actor.permissions.has(key))) throw new AppError("forbidden", "This person has more access than you, so you cannot change their account.");
}

/** Creates the account without a password and emails a link to set one. */
export async function inviteStaff(actor: Actor, input: z.input<typeof newStaff>) {
  assertCanManageUsers(actor);
  const { name, email, role } = newStaff.parse(input);
  const user = await db.transaction(async (tx) => {
    await assertMayGrant(tx, actor, role);
    const [created] = await tx.insert(users).values({ name, email }).onConflictDoNothing({ target: users.email }).returning({ id: users.id });
    if (!created) throw new AppError("conflict", "Someone with this email already has an account.");
    await tx.insert(userRoles).values({ userId: created.id, roleKey: role, grantedBy: actorId(actor) });
    await logActivity({ actorId: actorId(actor), action: "staff.invited", entity: { type: "user", id: created.id }, details: { role } }, tx);
    return created;
  });

  return sendInvitation({ id: user.id, name, email, role });
}

async function sendInvitation({ id, name, email, role }: { id: string; name: string; email: string; role: Role }) {
  const url = await createPasswordLink(id);
  const content = staffInviteEmail(await getEmailBrand(), { name, url, roleName: roleCatalogue[role].name, days: inviteDays });
  const { ok } = await sendEmail({ to: email, template: "staff-invite", content, entity: { type: "user", id } });
  return { id, url, emailSent: ok };
}

/** For someone who lost the first email or let it expire. Not for people who already have a password. */
export async function resendInvitation(actor: Staff, userId: string) {
  assertCanManageUsers(actor);
  const person = await db.transaction(async (tx) => {
    const [role] = await lockStaff(tx, userId);
    await assertMayManage(tx, actor, userId);
    const [user] = await tx.select().from(users).where(eq(users.id, userId));
    if (!user || user.emailVerified || user.disabledAt) throw new AppError("conflict", "This person has already set a password, or their account is disabled.");
    await logActivity({ actorId: actor.id, action: "staff.invited_again", entity: { type: "user", id: userId } }, tx);
    return { id: userId, name: user.name, email: user.email, role: role as Role };
  });
  return sendInvitation(person);
}

/** Everyone with an account, with their last sign-in. */
export async function listStaff() {
  const lastSignIn = db
    .select({ userId: activityLogs.actorId, at: max(activityLogs.createdAt).as("at") })
    .from(activityLogs)
    .where(eq(activityLogs.action, "auth.signed_in"))
    .groupBy(activityLogs.actorId)
    .as("last_sign_in");
  return db
    .select({ id: users.id, name: users.name, email: users.email, hasPassword: users.emailVerified, disabledAt: users.disabledAt, role: userRoles.roleKey, lastSignIn: lastSignIn.at })
    .from(users)
    .innerJoin(userRoles, eq(userRoles.userId, users.id))
    .leftJoin(lastSignIn, eq(lastSignIn.userId, users.id))
    .orderBy(asc(users.name));
}

export async function listRoleGrants(): Promise<Record<string, string[]>> {
  const rows = await db.select().from(rolePermissions);
  const grants: Record<string, string[]> = {};
  for (const { roleKey, permissionKey } of rows) (grants[roleKey] ??= []).push(permissionKey);
  return grants;
}

/** Super Admin always has everything, so only the other roles can be changed. */
export async function setRolePermissions(actor: Staff, role: Role, permissions: Permission[]) {
  assertCanManageUsers(actor);
  if (role === "super_admin") throw new AppError("forbidden", "Super Admin always has full access.");
  if (actor.roles.some(({ key }) => key === role)) throw new AppError("forbidden", "You cannot change the access of your own role.");
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('staff-changes'))`);
    const before = (await tx.select({ key: rolePermissions.permissionKey }).from(rolePermissions).where(eq(rolePermissions.roleKey, role))).map(({ key }) => key);
    const added = permissions.filter((key) => !before.includes(key));
    const removed = before.filter((key) => !permissions.some((kept) => kept === key));
    if ([...added, ...removed].some((key) => !actor.permissions.has(key))) throw new AppError("forbidden", "You can only give or take away access that you have yourself.");
    if (added.length + removed.length === 0) return;
    if (removed.length > 0) await tx.delete(rolePermissions).where(and(eq(rolePermissions.roleKey, role), inArray(rolePermissions.permissionKey, removed)));
    if (added.length > 0) await tx.insert(rolePermissions).values(added.map((permissionKey) => ({ roleKey: role, permissionKey })));
    await logActivity({ actorId: actor.id, action: "role.permissions_changed", entity: { type: "role", id: role }, details: { added, removed } }, tx);
  });
}

/** Uses Better Auth's own reset token, so the normal password page and its checks handle the rest. */
async function createPasswordLink(userId: string) {
  const context = await auth.$context;
  const token = crypto.randomUUID().replaceAll("-", "");
  const expiresAt = new Date(Date.now() + inviteDays * 86_400_000);
  await context.internalAdapter.createVerificationValue({ identifier: `reset-password:${token}`, value: userId, expiresAt });
  return `${env.BETTER_AUTH_URL}/reset-password?token=${token}&new=1`;
}

export async function changeStaffRole(actor: Staff, userId: string, role: Role) {
  assertCanManageUsers(actor);
  assertNotSelf(actor, userId);
  await db.transaction(async (tx) => {
    await assertMayGrant(tx, actor, role);
    const before = await lockStaff(tx, userId);
    await assertMayManage(tx, actor, userId);
    if (role !== "super_admin") await assertAnotherSuperAdmin(tx, userId);
    await tx.delete(userRoles).where(eq(userRoles.userId, userId));
    await tx.insert(userRoles).values({ userId, roleKey: role, grantedBy: actor.id });
    await logActivity({ actorId: actor.id, action: "staff.role_changed", entity: { type: "user", id: userId }, details: { from: before, to: role } }, tx);
  });
}

/** Disabling also ends every session the person has. */
export async function setStaffDisabled(actor: Staff, userId: string, disabled: boolean) {
  assertCanManageUsers(actor);
  assertNotSelf(actor, userId);
  await db.transaction(async (tx) => {
    await lockStaff(tx, userId);
    await assertMayManage(tx, actor, userId);
    if (disabled) await assertAnotherSuperAdmin(tx, userId);
    await tx
      .update(users)
      .set({ disabledAt: disabled ? new Date() : null })
      .where(eq(users.id, userId));
    if (disabled) await tx.delete(sessions).where(eq(sessions.userId, userId));
    await logActivity({ actorId: actor.id, action: disabled ? "staff.disabled" : "staff.enabled", entity: { type: "user", id: userId } }, tx);
  });
}

function assertNotSelf(actor: Staff, userId: string) {
  if (actor.id === userId) throw new AppError("forbidden", "You cannot change your own access. Ask another Super Admin.");
}

/** Staff changes run one at a time. Otherwise two Super Admins could remove each other in the same moment. */
async function lockStaff(tx: Transaction, userId: string) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext('staff-changes'))`);
  const current = await tx.select({ role: userRoles.roleKey }).from(userRoles).where(eq(userRoles.userId, userId));
  if (current.length === 0) throw new AppError("not_found", "That staff account no longer exists.");
  return current.map(({ role }) => role);
}

async function assertAnotherSuperAdmin(tx: Transaction, userId: string) {
  const active = await tx
    .select({ id: users.id })
    .from(users)
    .innerJoin(userRoles, eq(userRoles.userId, users.id))
    .where(and(eq(userRoles.roleKey, "super_admin"), isNull(users.disabledAt)));
  if (active.some(({ id }) => id === userId) && active.length === 1) {
    throw new AppError("conflict", "This is the only Super Admin. Give someone else that role first.");
  }
}
