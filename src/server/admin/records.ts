import "server-only";

import { asc, eq, isNotNull, isNull, max, sql } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { z } from "zod";

import type { Permission } from "@/auth/permissions";
import type { Staff } from "@/auth/staff";
import { db, type Transaction } from "@/db";
import {
  appointmentTypes,
  blogCategories,
  blogPosts,
  blogPostTags,
  blogTags,
  courseCategories,
  courseImages,
  courseInstructors,
  courses,
  galleryCategories,
  galleryImages,
  instructors,
  newsCategories,
  newsPosts,
  statistics,
  testimonials,
} from "@/db/schema";
import { type RecordKind, recordKinds } from "@/features/admin/kinds";
import { schoolZone } from "@/lib/dates";
import { logActivity } from "@/server/activity";
import { AppError } from "@/server/errors";
import { cleanRichText, plainText } from "@/server/rich-text";
import { zonedMoment } from "@/server/time-zone";
import { databaseCode, gone, InvalidInput, parseInput } from "./action";
import { slugify } from "./slug";

/* Field rules, with messages for the person filling in the form. */
const text = (max: number) => z.string().trim().min(1, "Fill this in.").max(max, `Use at most ${max} characters.`);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters.`)
    .transform((value) => value || null);
const id = z.uuid("Choose from the list.").nullable();
const ids = z.array(z.uuid()).max(100).transform((list) => [...new Set(list)]);
const flag = z.boolean();
const slug = z
  .string()
  .trim()
  .toLowerCase()
  .max(80, "Use at most 80 characters.")
  .regex(/^$|^[a-z0-9]+(-[a-z0-9]+)*$/, "Use only a to z, numbers and single dashes, such as latte-art.");
const lines = z.array(text(200)).max(40, "Use at most 40 lines.");
const richText = (max: number) =>
  z
    .string()
    .max(max, "This text is too long.")
    .transform((html) => {
      const clean = cleanRichText(html);
      // An empty editor still sends an empty paragraph.
      return plainText(clean) || clean.includes("<img") ? clean : "";
    });
/** From a date and time box, in Nepal time. */
const localMoment = z
  .string()
  .regex(/^$|^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Choose a date and time.")
  .transform((value) => (value ? zonedMoment(value.slice(0, 10), value.slice(11), schoolZone) : null));
const status = z.enum(["draft", "published", "archived"], "Choose a status.");
const seo = { seoTitle: optionalText(120), seoDescription: optionalText(300) };

const category = z.object({ name: text(60), slug });
const article = {
  title: text(160),
  slug,
  excerpt: z.string().trim().max(400, "Use at most 400 characters."),
  body: richText(200_000),
  coverId: id,
  categoryId: id,
  authorId: id,
  status,
  publishedAt: localMoment,
  isFeatured: flag,
  ...seo,
};

const schemas = {
  course: z.object({
    title: text(120),
    slug,
    summary: text(300),
    description: richText(100_000),
    categoryId: id,
    coverId: id,
    duration: optionalText(80),
    level: z.enum(["beginner", "intermediate", "advanced", "all_levels"], "Choose a level.").nullable(),
    schedule: optionalText(200),
    curriculum: z.array(z.object({ title: text(120), topics: lines })).max(40, "Use at most 40 parts."),
    outcomes: lines,
    requirements: lines,
    imageIds: ids,
    instructorIds: ids,
    status,
    isFeatured: flag,
    ...seo,
  }),
  courseCategory: category,
  instructor: z.object({ name: text(100), jobTitle: text(100), bio: z.string().trim().max(1200, "Use at most 1200 characters."), photoId: id, isVisible: flag }),
  testimonial: z.object({ name: text(100), quote: text(800), courseId: id, photoId: id, isVisible: flag }),
  statistic: z.object({ label: text(60), value: z.number("Enter a whole number.").int("Enter a whole number.").min(0, "Enter 0 or more.").max(1_000_000_000, "This number is too large."), suffix: optionalText(8), isVisible: flag }),
  galleryImage: z.object({ mediaId: z.uuid("Choose an image."), categoryId: id, caption: optionalText(200), isFeatured: flag }),
  galleryCategory: category,
  blogPost: z.object({ ...article, tagIds: ids }),
  blogCategory: category,
  blogTag: category,
  newsPost: z.object(article),
  newsCategory: category,
  appointmentType: z.object({
    name: text(80),
    description: z.string().trim().max(300, "Use at most 300 characters."),
    durationMinutes: z.number("Enter the length in minutes.").int("Enter whole minutes.").min(5, "Use at least 5 minutes.").max(480, "Use at most 480 minutes."),
    isActive: flag,
  }),
} satisfies Record<RecordKind, z.ZodType>;

export type RecordInput<K extends RecordKind> = z.input<(typeof schemas)[K]>;

/** The columns this file relies on. Which of the optional ones a table has is stated in its definition. */
type RecordTable = PgTable & Record<"id" | "createdAt", PgColumn> & Partial<Record<"slug" | "position" | "deletedAt", PgColumn>>;
type Row = Record<string, unknown> & { id: string };
type Data = Record<string, unknown>;

type Definition = {
  permission: Permission;
  table: RecordTable;
  /** The field used to describe the record in the activity log. */
  title: string;
  /** Deleting moves it to the trash first. */
  trash?: true;
  /** Turns checked input into column values. Anything returned as `relate` runs once the row exists. */
  prepare?: (data: Data, before: Row | null, staff: Staff) => { values: Data; relate?: (tx: Transaction, id: string) => Promise<void> };
};

/** A post without a date goes out now. One that is already out keeps its date. */
function publishDate(data: Data, before: Row | null) {
  return data.publishedAt ?? (data.status === "published" ? (before?.publishedAt ?? new Date()) : (before?.publishedAt ?? null));
}

const definitions: Record<RecordKind, Definition> = {
  course: {
    permission: "courses.manage",
    table: courses,
    title: "title",
    trash: true,
    prepare({ imageIds, instructorIds, ...values }, before) {
      return {
        values: { ...values, publishedAt: publishDate(values, before) },
        async relate(tx, courseId) {
          await tx.delete(courseImages).where(eq(courseImages.courseId, courseId));
          await tx.delete(courseInstructors).where(eq(courseInstructors.courseId, courseId));
          const images = (imageIds as string[]).map((mediaId, position) => ({ courseId, mediaId, position }));
          const teachers = (instructorIds as string[]).map((instructorId) => ({ courseId, instructorId }));
          if (images.length > 0) await tx.insert(courseImages).values(images);
          if (teachers.length > 0) await tx.insert(courseInstructors).values(teachers);
        },
      };
    },
  },
  courseCategory: { permission: "courses.manage", table: courseCategories, title: "name" },
  instructor: { permission: "courses.manage", table: instructors, title: "name", trash: true },
  testimonial: { permission: "testimonials.manage", table: testimonials, title: "name" },
  statistic: { permission: "testimonials.manage", table: statistics, title: "label" },
  galleryImage: { permission: "gallery.manage", table: galleryImages, title: "caption" },
  galleryCategory: { permission: "gallery.manage", table: galleryCategories, title: "name" },
  blogPost: {
    permission: "blog.manage",
    table: blogPosts,
    title: "title",
    trash: true,
    prepare({ tagIds, ...values }, before) {
      return {
        values: { ...values, publishedAt: publishDate(values, before) },
        async relate(tx, postId) {
          await tx.delete(blogPostTags).where(eq(blogPostTags.postId, postId));
          const tags = (tagIds as string[]).map((tagId) => ({ postId, tagId }));
          if (tags.length > 0) await tx.insert(blogPostTags).values(tags);
        },
      };
    },
  },
  blogCategory: { permission: "blog.manage", table: blogCategories, title: "name" },
  blogTag: { permission: "blog.manage", table: blogTags, title: "name" },
  newsPost: {
    permission: "news.manage",
    table: newsPosts,
    title: "title",
    trash: true,
    prepare: (values, before) => ({ values: { ...values, publishedAt: publishDate(values, before) } }),
  },
  newsCategory: { permission: "news.manage", table: newsCategories, title: "name" },
  appointmentType: { permission: "appointments.manage", table: appointmentTypes, title: "name" },
};

export const recordPermission = (kind: RecordKind) => definitions[kind].permission;

const entity = (kind: RecordKind, recordId: string) => ({ type: kind, id: recordId });
const isLive = (row: Data | null) => row?.status === "published" && row.publishedAt instanceof Date && row.publishedAt.getTime() <= Date.now();

export type SavedRecord = { id: string; title: string; slug: string | null; /** It has just become visible to the public. */ wentLive: boolean };

/** Creates the record when `recordId` is null, otherwise changes it. */
export async function saveRecord(kind: RecordKind, recordId: string | null, input: unknown, staff: Staff): Promise<SavedRecord> {
  const { table, title: titleField, trash, prepare } = definitions[kind];
  const data = parseInput(schemas[kind] as z.ZodType<Data>, input);
  try {
    return await db.transaction(async (tx) => {
      const before = recordId ? await lockRecord(tx, kind, recordId) : null;
      if (trash && before?.deletedAt) throw new AppError("conflict", "This is in the trash. Restore it before changing it.");

      const { values, relate } = prepare?.(data, before, staff) ?? { values: { ...data } };
      const title = String(values[titleField] ?? "");
      if (table.slug) values.slug = values.slug || before?.slug || (await freeSlug(tx, kind, title));
      if (table.position && !before) {
        const [last] = await tx.select({ position: max(table.position) }).from(table);
        values.position = Number(last?.position ?? -1) + 1;
      }

      const [saved] = before
        ? await tx.update(table).set(values as never).where(eq(table.id, before.id)).returning()
        : await tx.insert(table).values(values as never).returning();
      const row = saved as Row;
      await relate?.(tx, row.id);

      const wentLive = isLive(row) && !isLive(before);
      const verb = wentLive ? "published" : before ? "updated" : "created";
      await logActivity({ actorId: staff.id, action: `${kind}.${verb}`, entity: entity(kind, row.id), details: { title } }, tx);
      return { id: row.id, title, slug: (row.slug as string | undefined) ?? null, wentLive };
    });
  } catch (error) {
    if (databaseCode(error) === "23505" && table.slug) throw new InvalidInput({ slug: `Another ${recordKinds[kind].one} uses this address${trash ? ", or one in the trash" : ""}. Choose a different one.` });
    if (databaseCode(error) === "23503") throw new AppError("conflict", "Something you chose has been deleted in the meantime. Reload the page and choose again.");
    throw error;
  }
}

/** Moves it to the trash if this kind has one. Otherwise it is gone for good. */
export async function removeRecord(kind: RecordKind, recordId: string, staff: Staff) {
  const { table, title, trash } = definitions[kind];
  if (!trash) return destroyRecord(kind, recordId, staff);
  await db.transaction(async (tx) => {
    const row = await lockRecord(tx, kind, recordId);
    if (row.deletedAt) return;
    await tx.update(table).set({ deletedAt: new Date() } as never).where(eq(table.id, recordId));
    await logActivity({ actorId: staff.id, action: `${kind}.trashed`, entity: entity(kind, recordId), details: { title: row[title] ?? "" } }, tx);
  });
}

export async function restoreRecord(kind: RecordKind, recordId: string, staff: Staff) {
  const { table, title, trash } = definitions[kind];
  if (!trash) throw gone();
  await db.transaction(async (tx) => {
    const row = await lockRecord(tx, kind, recordId);
    if (!row.deletedAt) return;
    // It comes back as a draft where possible, so nothing reappears on the site by surprise.
    await tx.update(table).set({ deletedAt: null, ...("status" in row && { status: "draft" }) } as never).where(eq(table.id, recordId));
    await logActivity({ actorId: staff.id, action: `${kind}.restored`, entity: entity(kind, recordId), details: { title: row[title] ?? "" } }, tx);
  });
}

/** Deletes for good. Kinds with a trash have to be in it first. */
export async function destroyRecord(kind: RecordKind, recordId: string, staff: Staff) {
  const { table, title, trash } = definitions[kind];
  try {
    await db.transaction(async (tx) => {
      const row = await lockRecord(tx, kind, recordId);
      if (trash && !row.deletedAt) throw new AppError("conflict", "Move it to the trash first.");
      await tx.delete(table).where(eq(table.id, recordId));
      await logActivity({ actorId: staff.id, action: `${kind}.deleted`, entity: entity(kind, recordId), details: { title: row[title] ?? "" } }, tx);
    });
  } catch (error) {
    // Only appointment types are protected like this.
    if (databaseCode(error) === "23503" || databaseCode(error) === "23001") throw new AppError("conflict", "Appointments use this type, so it cannot be deleted. Switch it off instead.");
    throw error;
  }
}

export type Direction = "first" | "up" | "down";

/** Moves a record in the order visitors see. */
export async function moveRecord(kind: RecordKind, recordId: string, direction: Direction, staff: Staff) {
  const { table } = definitions[kind];
  if (!table.position) throw gone();
  const position = table.position;
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`order:${kind}`}))`);
    const rows = await tx
      .select({ id: table.id })
      .from(table)
      .where(table.deletedAt ? isNull(table.deletedAt) : undefined)
      .orderBy(asc(position), asc(table.createdAt));
    const order = rows.map((row) => row.id as string);
    const from = order.indexOf(recordId);
    if (from < 0) throw gone();
    const to = direction === "first" ? 0 : Math.min(Math.max(from + (direction === "up" ? -1 : 1), 0), order.length - 1);
    if (to === from) return;
    order.splice(to, 0, ...order.splice(from, 1));
    await tx.execute(sql`
      update ${table} set "position" = moved.place - 1
      from unnest(${sql.param(order)}::uuid[]) with ordinality as moved(id, place)
      where ${table}."id" = moved.id and ${table}."position" <> moved.place - 1`);
    await logActivity({ actorId: staff.id, action: `${kind}.reordered`, entity: entity(kind, recordId) }, tx);
  });
}

/** Adds several library images to the end of the gallery. Images that are already in it are skipped. */
export async function addGalleryImages(input: unknown, staff: Staff) {
  const { mediaIds, categoryId } = parseInput(z.object({ mediaIds: ids.pipe(z.array(z.string()).min(1, "Choose at least one image.")), categoryId: id }), input);
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('order:galleryImage'))`);
    const existing = await tx.select({ mediaId: galleryImages.mediaId, position: galleryImages.position }).from(galleryImages);
    const known = new Set(existing.map(({ mediaId }) => mediaId));
    const next = existing.reduce((highest, { position }) => Math.max(highest, position + 1), 0);
    const added = mediaIds.filter((mediaId) => !known.has(mediaId)).map((mediaId, i) => ({ mediaId, categoryId, position: next + i }));
    if (added.length === 0) throw new AppError("conflict", "These images are already in the gallery.");
    await tx.insert(galleryImages).values(added);
    await logActivity({ actorId: staff.id, action: "galleryImage.created", details: { count: added.length } }, tx);
    return added.length;
  });
}

async function lockRecord(tx: Transaction, kind: RecordKind, recordId: string): Promise<Row> {
  const { table } = definitions[kind];
  const [row] = await tx.select().from(table).where(eq(table.id, recordId)).for("update");
  if (!row) throw gone();
  return row as Row;
}

/** An address made from the title, with a number added when it is taken. */
async function freeSlug(tx: Transaction, kind: RecordKind, title: string) {
  const { table } = definitions[kind];
  // Titles in Devanagari leave nothing usable, so those start from the kind of record.
  const base = slugify(title) || slugify(recordKinds[kind].one);
  const rows = await tx.select({ slug: table.slug! }).from(table).where(sql`${table.slug!} like ${`${base}%`}`);
  const taken = new Set(rows.map((row) => row.slug as string));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

/** How many records of a kind are in the trash. */
export async function countTrash(kind: RecordKind) {
  const { table } = definitions[kind];
  return table.deletedAt ? db.$count(table, isNotNull(table.deletedAt)) : 0;
}
