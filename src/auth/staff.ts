import "server-only";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { db } from "@/db";
import { rolePermissions, roles, userRoles, users } from "@/db/schema";
import { AppError } from "@/server/errors";
import { auth } from ".";
import type { Permission } from "./permissions";

export type Staff = { id: string; name: string; email: string; roles: { key: string; name: string }[]; permissions: ReadonlySet<string> };

/** Reads roles and permissions from the database each time, so a change applies to the person's next request. */
export async function loadStaff(userId: string): Promise<Staff | null> {
  const rows = await db
    .select({ id: users.id, name: users.name, email: users.email, disabledAt: users.disabledAt, roleKey: roles.key, roleName: roles.name, permission: rolePermissions.permissionKey })
    .from(users)
    .innerJoin(userRoles, eq(userRoles.userId, users.id))
    .innerJoin(roles, eq(roles.key, userRoles.roleKey))
    .leftJoin(rolePermissions, eq(rolePermissions.roleKey, roles.key))
    .where(eq(users.id, userId));
  const [first] = rows;
  if (!first || first.disabledAt) return null;
  return {
    id: first.id,
    name: first.name,
    email: first.email,
    roles: [...new Map(rows.map((row) => [row.roleKey, { key: row.roleKey, name: row.roleName }])).values()],
    permissions: new Set(rows.flatMap((row) => row.permission ?? [])),
  };
}

/** The signed-in staff member, or null. Everything that needs protection goes through one of the functions below. */
export const getStaff = cache(async (): Promise<Staff | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  return session ? loadStaff(session.user.id) : null;
});

/** For admin pages. Sends visitors to the sign-in page. */
export async function requireStaffPage(permission?: Permission) {
  const staff = await getStaff();
  if (!staff) redirect("/login");
  if (permission && !staff.permissions.has(permission)) notFound();
  return staff;
}

/** For server actions and API routes that every staff member may use, such as their own account. */
export async function requireStaff() {
  const staff = await getStaff();
  if (!staff) throw new AppError("unauthenticated", "Please sign in again.");
  return staff;
}

/** For server actions and API routes. */
export async function requirePermission(permission: Permission) {
  const staff = await requireStaff();
  if (!staff.permissions.has(permission)) throw new AppError("forbidden", "Your role does not allow this.");
  return staff;
}
