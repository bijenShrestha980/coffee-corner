import { type AnyPgColumn, boolean, index, integer, jsonb, pgEnum, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";

import { id, moment, seo, softDelete, timestamps } from "./columns";
import { mediaAssets } from "./media";

/** Shared by courses, blog posts and news. "archived" keeps a page out of the site without deleting it. */
export const publishStatus = pgEnum("publish_status", ["draft", "published", "archived"]);
export const courseLevel = pgEnum("course_level", ["beginner", "intermediate", "advanced", "all_levels"]);

const photo = () => uuid().references((): AnyPgColumn => mediaAssets.id, { onDelete: "set null" });

export const courseCategories = pgTable("course_categories", {
  id: id(),
  name: text().notNull(),
  slug: text().notNull().unique(),
  position: integer().notNull().default(0),
  ...timestamps,
});

export const instructors = pgTable("instructors", {
  id: id(),
  name: text().notNull(),
  slug: text().notNull().unique(),
  jobTitle: text().notNull(),
  bio: text().notNull().default(""),
  photoId: photo(),
  position: integer().notNull().default(0),
  isVisible: boolean().notNull().default(true),
  ...timestamps,
  ...softDelete,
});

export type CurriculumModule = { title: string; topics: string[] };

export const courses = pgTable(
  "courses",
  {
    id: id(),
    slug: text().notNull().unique(),
    title: text().notNull(),
    summary: text().notNull(),
    /** Sanitised HTML. */
    description: text().notNull().default(""),
    categoryId: uuid().references(() => courseCategories.id, { onDelete: "set null" }),
    coverId: photo(),
    /** Free text such as "4 weeks", because schools describe length in different ways. */
    duration: text(),
    /** Null when not decided. Pages leave empty details out. */
    level: courseLevel(),
    curriculum: jsonb().$type<CurriculumModule[]>().notNull().default([]),
    outcomes: text().array().notNull().default([]),
    requirements: text().array().notNull().default([]),
    schedule: text(),
    status: publishStatus().notNull().default("draft"),
    isFeatured: boolean().notNull().default(false),
    position: integer().notNull().default(0),
    publishedAt: moment(),
    ...seo,
    ...timestamps,
    ...softDelete,
  },
  (t) => [index().on(t.status, t.position), index().on(t.categoryId)],
);

export const courseImages = pgTable(
  "course_images",
  {
    courseId: uuid()
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    mediaId: uuid()
      .notNull()
      .references(() => mediaAssets.id, { onDelete: "cascade" }),
    position: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.courseId, t.mediaId] })],
);

export const courseInstructors = pgTable(
  "course_instructors",
  {
    courseId: uuid()
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    instructorId: uuid()
      .notNull()
      .references(() => instructors.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.courseId, t.instructorId] }), index().on(t.instructorId)],
);
