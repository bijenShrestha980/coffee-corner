import type { NodePgDatabase } from "drizzle-orm/node-postgres";

import { allPermissions, allRoles, permissionCatalogue, roleCatalogue } from "@/auth/permissions";
import { homeDefaults } from "@/features/home/defaults";
import * as schema from "./schema";

/**
 * Adds what the site cannot run without. Nothing here overwrites a row that exists, apart from two things:
 * descriptions follow the code, and Super Admin always holds every permission.
 */
export async function seedEssentials(db: NodePgDatabase<typeof schema>) {
  await db.transaction(async (tx) => {
    const existingRoles = new Set((await tx.select({ key: schema.roles.key }).from(schema.roles)).map(({ key }) => key));
    const existingPermissions = new Set((await tx.select({ key: schema.permissions.key }).from(schema.permissions)).map(({ key }) => key));

    for (const key of allRoles) {
      const role = roleCatalogue[key];
      await tx.insert(schema.roles).values({ key, ...role }).onConflictDoUpdate({ target: schema.roles.key, set: role });
    }
    for (const key of allPermissions) {
      const { description, roles } = permissionCatalogue[key];
      await tx.insert(schema.permissions).values({ key, description }).onConflictDoUpdate({ target: schema.permissions.key, set: { description } });
      // Default grants apply only when the role or permission is new. Later changes by staff are kept.
      const grants = ["super_admin", ...roles.filter((role) => !existingRoles.has(role) || !existingPermissions.has(key))];
      await tx
        .insert(schema.rolePermissions)
        .values(grants.map((roleKey) => ({ roleKey, permissionKey: key })))
        .onConflictDoNothing();
    }

    await tx
      .insert(schema.pageSections)
      .values(Object.entries(homeDefaults).map(([section, content]) => ({ page: "home", section, content })))
      .onConflictDoNothing();
  });
}
