import type { NodePgDatabase } from "drizzle-orm/node-postgres";

import { allPermissions, allRoles, permissionCatalogue, roleCatalogue } from "@/auth/permissions";
import { pages } from "@/features/pages";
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
      .values(Object.entries(pages).flatMap(([page, { defaults }]) => Object.entries(defaults).map(([section, content]) => ({ page, section, content }))))
      .onConflictDoNothing();

    // The course named on the school's certificate. Only its known details are filled in. Added once, to an empty list.
    if ((await tx.$count(schema.courses)) === 0) await tx.insert(schema.courses).values(baristaTraining);
    if ((await tx.$count(schema.appointmentTypes)) === 0) {
      await tx.insert(schema.appointmentTypes).values({ name: "Visit the school", description: "See where you will train, meet us and ask about the courses.", durationMinutes: 30 });
    }
  });
}

const baristaTraining: typeof schema.courses.$inferInsert = {
  slug: "barista-training-program",
  title: "Barista Training Program",
  summary: "Practical training in espresso preparation, milk steaming and latte art.",
  description: "<p>Learn the three skills behind every good coffee, one after the other, and practise them at the machine.</p><p>When you complete the program you receive a Coffee Corner certificate for your practical skills.</p>",
  curriculum: [
    { title: "Espresso preparation", topics: [] },
    { title: "Milk steaming", topics: [] },
    { title: "Latte art", topics: [] },
  ],
  status: "published",
  isFeatured: true,
  publishedAt: new Date("2026-12-29T00:00:00Z"),
};
