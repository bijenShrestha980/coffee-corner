import "server-only";

import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";

import type { Staff } from "@/auth/staff";
import { db } from "@/db";
import { blogPosts, courseImages, courses, galleryImages, instructors, mediaAssets, newsPosts, pageSections, testimonials, websiteSettings } from "@/db/schema";
import { logActivity } from "@/server/activity";
import { storageProvider } from "@/server/storage";
import { gone, parseInput } from "./action";
import { contains } from "./query";

export const mediaPageSize = 30;

export type LibraryImage = { id: string; src: string; alt: string; name: string; width: number; height: number; sizeBytes: number; createdAt: string };

export async function listMedia({ q = "", page = 1 }: { q?: string; page?: number }) {
  if (!storageProvider) return { images: [], total: 0 };
  const where = and(eq(mediaAssets.status, "ready"), contains(q, mediaAssets.originalName, mediaAssets.alt));
  const [rows, total] = await Promise.all([
    db
      .select()
      .from(mediaAssets)
      .where(where)
      .orderBy(desc(mediaAssets.createdAt), desc(mediaAssets.id))
      .limit(mediaPageSize)
      .offset((page - 1) * mediaPageSize),
    db.$count(mediaAssets, where),
  ]);
  return { images: rows.map(toLibraryImage), total };
}

export async function getMedia(id: string) {
  const [row] = await db.select().from(mediaAssets).where(and(eq(mediaAssets.id, id), eq(mediaAssets.status, "ready")));
  return row && storageProvider ? toLibraryImage(row) : null;
}

function toLibraryImage(row: typeof mediaAssets.$inferSelect): LibraryImage {
  return { id: row.id, src: storageProvider!.publicUrl(row.storageKey), alt: row.alt, name: row.originalName, width: row.width!, height: row.height!, sizeBytes: row.sizeBytes, createdAt: row.createdAt.toISOString() };
}

/** Where an image appears, so that nobody deletes one that is in use. Text columns are searched for its file name. */
export async function findMediaUse(id: string): Promise<{ where: string; title: string }[]> {
  const mentions = (column: unknown) => sql`${column}::text like ${`%media/${id}%`}`;
  const lists = await Promise.all([
    db.select({ title: courses.title }).from(courses).where(sql`${courses.coverId} = ${id} or ${mentions(courses.description)}`).then(name("Course")),
    db.select({ title: courses.title }).from(courseImages).innerJoin(courses, eq(courses.id, courseImages.courseId)).where(eq(courseImages.mediaId, id)).then(name("Course photos")),
    db.select({ title: instructors.name }).from(instructors).where(eq(instructors.photoId, id)).then(name("Instructor")),
    db.select({ title: testimonials.name }).from(testimonials).where(eq(testimonials.photoId, id)).then(name("Testimonial")),
    db.select({ title: sql<string>`coalesce(${galleryImages.caption}, 'Photo without caption')` }).from(galleryImages).where(eq(galleryImages.mediaId, id)).then(name("Gallery")),
    db.select({ title: blogPosts.title }).from(blogPosts).where(sql`${blogPosts.coverId} = ${id} or ${mentions(blogPosts.body)}`).then(name("Blog")),
    db.select({ title: newsPosts.title }).from(newsPosts).where(sql`${newsPosts.coverId} = ${id} or ${mentions(newsPosts.body)}`).then(name("News")),
    db.select({ title: sql<string>`${pageSections.page} || ', ' || ${pageSections.section}` }).from(pageSections).where(mentions(pageSections.content)).then(name("Page")),
    db.select({ title: websiteSettings.key }).from(websiteSettings).where(mentions(websiteSettings.value)).then(name("Settings")),
  ]);
  return lists.flat();
}

const name = (where: string) => (rows: { title: string }[]) => rows.map(({ title }) => ({ where, title }));

export async function describeMedia(id: string, input: unknown, staff: Staff) {
  const { alt } = parseInput(z.object({ alt: z.string().trim().max(300, "Use at most 300 characters.") }), input);
  await db.transaction(async (tx) => {
    const [row] = await tx.update(mediaAssets).set({ alt }).where(eq(mediaAssets.id, id)).returning();
    if (!row) throw gone();
    await logActivity({ actorId: staff.id, action: "media.updated", entity: { type: "media", id }, details: { title: row.originalName } }, tx);
  });
}
