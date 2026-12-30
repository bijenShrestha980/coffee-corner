import "server-only";

import { and, asc, desc, eq, isNull, lte, sql } from "drizzle-orm";

import { db } from "@/db";
import { courseCategories, courseImages, courseInstructors, courses, instructors, mediaAssets } from "@/db/schema";
import { cleanRichText } from "@/server/rich-text";
import { photoColumns, toPhoto } from "./photos";

export const isPublicCourse = and(eq(courses.status, "published"), isNull(courses.deletedAt), lte(courses.publishedAt, sql`now()`));

const summaryColumns = {
  id: courses.id,
  slug: courses.slug,
  title: courses.title,
  summary: courses.summary,
  duration: courses.duration,
  level: courses.level,
  category: { name: courseCategories.name, slug: courseCategories.slug },
  cover: photoColumns,
};

export async function listCourses(options: { featuredFirst?: boolean; limit?: number } = {}) {
  const rows = await db
    .select(summaryColumns)
    .from(courses)
    .leftJoin(courseCategories, eq(courseCategories.id, courses.categoryId))
    .leftJoin(mediaAssets, eq(mediaAssets.id, courses.coverId))
    .where(isPublicCourse)
    .orderBy(...(options.featuredFirst ? [desc(courses.isFeatured)] : []), asc(courses.position), asc(courses.title))
    .limit(options.limit ?? 200);
  return rows.map((row) => ({ ...row, cover: toPhoto(row.cover) }));
}
export type CourseSummary = Awaited<ReturnType<typeof listCourses>>[number];

/** For the course list in the enquiry form. */
export async function listCourseOptions() {
  return db.select({ id: courses.id, slug: courses.slug, title: courses.title }).from(courses).where(isPublicCourse).orderBy(asc(courses.position), asc(courses.title));
}

export async function getCourse(slug: string) {
  const [row] = await db
    .select({ course: courses, category: summaryColumns.category, cover: photoColumns })
    .from(courses)
    .leftJoin(courseCategories, eq(courseCategories.id, courses.categoryId))
    .leftJoin(mediaAssets, eq(mediaAssets.id, courses.coverId))
    .where(and(eq(courses.slug, slug), isPublicCourse));
  if (!row) return null;

  const [images, teachers] = await Promise.all([
    db.select(photoColumns).from(courseImages).innerJoin(mediaAssets, eq(mediaAssets.id, courseImages.mediaId)).where(eq(courseImages.courseId, row.course.id)).orderBy(asc(courseImages.position)),
    listInstructors(row.course.id),
  ]);
  const { course } = row;
  return {
    id: course.id,
    slug: course.slug,
    title: course.title,
    summary: course.summary,
    description: cleanRichText(course.description),
    duration: course.duration,
    level: course.level,
    schedule: course.schedule,
    curriculum: course.curriculum,
    outcomes: course.outcomes,
    requirements: course.requirements,
    seoTitle: course.seoTitle,
    seoDescription: course.seoDescription,
    category: row.category,
    cover: toPhoto(row.cover),
    images: images.flatMap((image) => toPhoto(image) ?? []),
    instructors: teachers,
  };
}

/** All visible instructors, or those who teach one course. */
export async function listInstructors(courseId?: string) {
  const query = db
    .select({ id: instructors.id, name: instructors.name, jobTitle: instructors.jobTitle, bio: instructors.bio, photo: photoColumns })
    .from(instructors)
    .leftJoin(mediaAssets, eq(mediaAssets.id, instructors.photoId))
    .$dynamic();
  if (courseId) query.innerJoin(courseInstructors, and(eq(courseInstructors.instructorId, instructors.id), eq(courseInstructors.courseId, courseId)));
  const rows = await query.where(and(eq(instructors.isVisible, true), isNull(instructors.deletedAt))).orderBy(asc(instructors.position), asc(instructors.name));
  return rows.map((row) => ({ ...row, photo: toPhoto(row.photo) }));
}
export type InstructorProfile = Awaited<ReturnType<typeof listInstructors>>[number];
