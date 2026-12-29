import { boolean, index, integer, jsonb, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";
import { id, timestamps } from "./columns";
import { courses } from "./courses";
import { mediaAssets } from "./media";

/** One row per settings group. The shape of each value is checked in src/server/settings.ts. */
export const websiteSettings = pgTable("website_settings", {
  key: text().primaryKey(),
  value: jsonb().$type<unknown>().notNull(),
  updatedBy: uuid().references(() => users.id, { onDelete: "set null" }),
  ...timestamps,
});

/** Editable sections of fixed pages such as the homepage. Each section's content has its own schema in code. */
export const pageSections = pgTable(
  "page_sections",
  {
    page: text().notNull(),
    section: text().notNull(),
    content: jsonb().$type<unknown>().notNull(),
    isVisible: boolean().notNull().default(true),
    updatedBy: uuid().references(() => users.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (t) => [primaryKey({ columns: [t.page, t.section] })],
);

export const testimonials = pgTable(
  "testimonials",
  {
    id: id(),
    name: text().notNull(),
    quote: text().notNull(),
    courseId: uuid().references(() => courses.id, { onDelete: "set null" }),
    photoId: uuid().references(() => mediaAssets.id, { onDelete: "set null" }),
    position: integer().notNull().default(0),
    isVisible: boolean().notNull().default(false),
    ...timestamps,
  },
  (t) => [index().on(t.isVisible, t.position)],
);

/** Numbers shown on the homepage. Starts empty: only figures the school has verified belong here. */
export const statistics = pgTable("statistics", {
  id: id(),
  label: text().notNull(),
  value: integer().notNull(),
  suffix: text(),
  position: integer().notNull().default(0),
  isVisible: boolean().notNull().default(true),
  ...timestamps,
});
