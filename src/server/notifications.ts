import "server-only";

import { randomUUID } from "node:crypto";

import { and, eq, isNull, ne } from "drizzle-orm";

import type { Permission } from "@/auth/permissions";
import { db } from "@/db";
import { notifications, rolePermissions, userRoles, users } from "@/db/schema";
import { type PushProvider, pushProvider } from "./push";

type StaffNotice = {
  /** Everyone who holds this permission is told. */
  permission: Permission;
  /** The person who caused it, who does not need to be told. */
  except?: string;
  kind: string;
  /** Shown in the admin. May name the visitor. */
  title: string;
  body?: string;
  href: string;
  /** Shown on lock screens, so it must not contain personal details. Leave out to skip push. */
  push?: { title: string; body: string };
};

/** Never throws: a failed notice must not undo the enquiry or booking behind it. */
export async function notifyStaff(notice: StaffNotice, provider: PushProvider | null = pushProvider) {
  try {
    const recipients = await db
      .selectDistinct({ id: users.id })
      .from(users)
      .innerJoin(userRoles, eq(userRoles.userId, users.id))
      .innerJoin(rolePermissions, eq(rolePermissions.roleKey, userRoles.roleKey))
      .where(and(eq(rolePermissions.permissionKey, notice.permission), isNull(users.disabledAt), notice.except ? ne(users.id, notice.except) : undefined));
    if (recipients.length === 0) return;

    const { kind, title, body = "", href } = notice;
    await db.insert(notifications).values(recipients.map(({ id }) => ({ userId: id, kind, title, body, href })));
    if (notice.push && provider) {
      await provider.send({ id: randomUUID(), userIds: recipients.map(({ id }) => id), path: href, ...notice.push });
    }
  } catch (error) {
    console.error(`Staff notice "${notice.kind}" failed:`, error instanceof Error ? error.message : error);
  }
}
