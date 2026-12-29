import { index, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";
import { moment } from "./columns";

export const roles = pgTable("roles", {
  key: text().primaryKey(),
  name: text().notNull(),
  description: text().notNull(),
});

export const permissions = pgTable("permissions", {
  key: text().primaryKey(),
  description: text().notNull(),
});

export const rolePermissions = pgTable(
  "role_permissions",
  {
    roleKey: text()
      .notNull()
      .references(() => roles.key, { onDelete: "cascade", onUpdate: "cascade" }),
    permissionKey: text()
      .notNull()
      .references(() => permissions.key, { onDelete: "cascade", onUpdate: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.roleKey, t.permissionKey] })],
);

export const userRoles = pgTable(
  "user_roles",
  {
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // A role that is in use cannot be deleted.
    roleKey: text()
      .notNull()
      .references(() => roles.key, { onDelete: "restrict", onUpdate: "cascade" }),
    grantedBy: uuid().references(() => users.id, { onDelete: "set null" }),
    createdAt: moment().notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.roleKey] }), index().on(t.roleKey)],
);
