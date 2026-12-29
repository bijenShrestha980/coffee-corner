import { randomUUID } from "node:crypto";

import { auth } from "@/auth";
import type { Role } from "@/auth/permissions";
import { loadStaff } from "@/auth/staff";
import { db } from "@/db";
import { accounts, userRoles, users } from "@/db/schema";

export const password = "correct horse battery";
let hash: Promise<string> | undefined;

export async function createStaff(role: Role, options: { emailVerified?: boolean } = {}) {
  hash ??= auth.$context.then((context) => context.password.hash(password));
  const id = randomUUID();
  const email = `${role}-${id.slice(0, 8)}@example.com`;
  await db.insert(users).values({ id, email, name: `Test ${role}`, emailVerified: options.emailVerified ?? true });
  await db.insert(userRoles).values({ userId: id, roleKey: role });
  await db.insert(accounts).values({ userId: id, accountId: id, providerId: "credential", password: await hash });
  return (await loadStaff(id))!;
}
