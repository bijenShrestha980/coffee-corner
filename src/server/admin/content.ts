import "server-only";

import { and, asc, count, desc, eq, inArray, isNotNull, isNull, lte, sql } from "drizzle-orm";

import { db } from "@/db";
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
  mediaAssets,
  newsCategories,
  newsPosts,
  publishStatus,
  statistics,
  testimonials,
  userRoles,
  users,
} from "@/db/schema";
import type { ArticleKind } from "@/server/content/articles";
import { photoColumns, toPhoto } from "@/server/content/photos";
import { contains, oneOf, pageSize } from "./query";

/* What the admin lists and forms show. Unlike src/server/content, this includes drafts, hidden entries and the trash. */

export type ContentFilters = { q: string; status: string; category: string; view: string };

export async function listCoursesForStaff({ q, status, category, view }: ContentFilters) {
  const chosen = oneOf(status, publishStatus.enumValues);
  return db
    .select({ id: courses.id, title: courses.title, slug: courses.slug, status: courses.status, publishedAt: courses.publishedAt, isFeatured: courses.isFeatured, updatedAt: courses.updatedAt, category: courseCategories.name })
    .from(courses)
    .leftJoin(courseCategories, eq(courseCategories.id, courses.categoryId))
    .where(
      and(
        view === "trash" ? isNotNull(courses.deletedAt) : isNull(courses.deletedAt),
        chosen ? eq(courses.status, chosen) : undefined,
        category ? eq(courseCategories.slug, category) : undefined,
        contains(q, courses.title, courses.summary),
      ),
    )
    .orderBy(asc(courses.position), asc(courses.createdAt));
}

export async function getCourseForStaff(id: string) {
  const [course] = await db.select().from(courses).where(eq(courses.id, id));
  if (!course) return null;
  const [images, teachers] = await Promise.all([
    db.select({ id: courseImages.mediaId }).from(courseImages).where(eq(courseImages.courseId, id)).orderBy(asc(courseImages.position)),
    db.select({ id: courseInstructors.instructorId }).from(courseInstructors).where(eq(courseInstructors.courseId, id)),
  ]);
  return { ...course, imageIds: images.map((image) => image.id), instructorIds: teachers.map((teacher) => teacher.id) };
}

// Both pairs of tables have the same columns, which TypeScript cannot see by itself.
const articleTables = {
  blog: { posts: blogPosts, categories: blogCategories },
  news: { posts: newsPosts as unknown as typeof blogPosts, categories: newsCategories as unknown as typeof blogCategories },
};

export async function listArticlesForStaff(kind: ArticleKind, { q, status, category, view }: ContentFilters, page: number) {
  const { posts, categories } = articleTables[kind];
  const chosen = oneOf(status, [...publishStatus.enumValues, "scheduled"]);
  const isDue = lte(posts.publishedAt, sql`now()`);
  const where = and(
    view === "trash" ? isNotNull(posts.deletedAt) : isNull(posts.deletedAt),
    chosen === "scheduled" ? and(eq(posts.status, "published"), sql`not (${isDue})`) : chosen === "published" ? and(eq(posts.status, "published"), isDue) : chosen ? eq(posts.status, chosen) : undefined,
    category ? eq(categories.slug, category) : undefined,
    contains(q, posts.title, posts.excerpt),
  );
  const from = () => db.select({ id: posts.id, title: posts.title, slug: posts.slug, status: posts.status, publishedAt: posts.publishedAt, isFeatured: posts.isFeatured, updatedAt: posts.updatedAt, category: categories.name, author: users.name }).from(posts).leftJoin(categories, eq(categories.id, posts.categoryId)).leftJoin(users, eq(users.id, posts.authorId));
  const [rows, [counted]] = await Promise.all([
    from()
      .where(where)
      // Drafts without a date first, then the newest.
      .orderBy(sql`${posts.publishedAt} desc nulls first`, desc(posts.updatedAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ total: count() }).from(posts).leftJoin(categories, eq(categories.id, posts.categoryId)).where(where),
  ]);
  return { rows, total: counted?.total ?? 0 };
}

export async function getArticleForStaff(kind: ArticleKind, id: string) {
  const { posts } = articleTables[kind];
  const [post] = await db.select().from(posts).where(eq(posts.id, id));
  if (!post) return null;
  const tags = kind === "blog" ? await db.select({ id: blogPostTags.tagId }).from(blogPostTags).where(eq(blogPostTags.postId, id)) : [];
  return { ...post, tagIds: tags.map((tag) => tag.id) };
}

/** People who can be named as the author. */
export const listAuthors = () => db.select({ id: users.id, name: users.name }).from(users).innerJoin(userRoles, eq(userRoles.userId, users.id)).orderBy(asc(users.name));

const categoryTables = {
  course: { table: courseCategories, items: courses, link: courses.categoryId },
  blog: { table: blogCategories, items: blogPosts, link: blogPosts.categoryId },
  news: { table: newsCategories, items: newsPosts, link: newsPosts.categoryId },
  gallery: { table: galleryCategories, items: galleryImages, link: galleryImages.categoryId },
} as const;

/** Categories with the number of entries in each. */
export async function listCategories(of: keyof typeof categoryTables) {
  const { table, items, link } = categoryTables[of] as unknown as (typeof categoryTables)["course"];
  const order = "position" in table ? [asc(table.position), asc(table.createdAt)] : [asc((table as typeof courseCategories).name)];
  return db.select({ id: table.id, name: table.name, slug: table.slug, used: count(items.id) }).from(table).leftJoin(items, eq(link, table.id)).groupBy(table.id).orderBy(...order);
}
export const listTags = () => db.select({ id: blogTags.id, name: blogTags.name, slug: blogTags.slug, used: count(blogPostTags.postId) }).from(blogTags).leftJoin(blogPostTags, eq(blogPostTags.tagId, blogTags.id)).groupBy(blogTags.id).orderBy(asc(blogTags.name));

export async function listInstructorsForStaff(view = "") {
  const rows = await db
    .select({ row: instructors, photo: photoColumns })
    .from(instructors)
    .leftJoin(mediaAssets, eq(mediaAssets.id, instructors.photoId))
    .where(view === "trash" ? isNotNull(instructors.deletedAt) : isNull(instructors.deletedAt))
    .orderBy(asc(instructors.position), asc(instructors.createdAt));
  return rows.map(({ row, photo }) => ({ ...row, photo: toPhoto(photo) }));
}

export async function listTestimonialsForStaff() {
  const rows = await db
    .select({ row: testimonials, course: courses.title, photo: photoColumns })
    .from(testimonials)
    .leftJoin(courses, eq(courses.id, testimonials.courseId))
    .leftJoin(mediaAssets, eq(mediaAssets.id, testimonials.photoId))
    .orderBy(asc(testimonials.position), asc(testimonials.createdAt));
  return rows.map(({ row, course, photo }) => ({ ...row, course, photo: toPhoto(photo) }));
}
export const listStatisticsForStaff = () => db.select().from(statistics).orderBy(asc(statistics.position), asc(statistics.createdAt));
export const listAppointmentTypesForStaff = () => db.select().from(appointmentTypes).orderBy(asc(appointmentTypes.position), asc(appointmentTypes.createdAt));

export async function listGalleryForStaff(category = "") {
  const rows = await db
    .select({ row: galleryImages, category: galleryCategories.name, photo: photoColumns })
    .from(galleryImages)
    .innerJoin(mediaAssets, eq(mediaAssets.id, galleryImages.mediaId))
    .leftJoin(galleryCategories, eq(galleryCategories.id, galleryImages.categoryId))
    .where(category ? eq(galleryCategories.slug, category) : undefined)
    .orderBy(asc(galleryImages.position), asc(galleryImages.createdAt));
  return rows.map(({ row, category: name, photo }) => ({ ...row, category: name, photo: toPhoto(photo) }));
}

/** Pictures for a form that only stores ids. */
export async function loadPhotos(ids: (string | null)[]) {
  const wanted = ids.filter((id) => id !== null);
  if (wanted.length === 0) return {};
  const rows = await db.select({ id: mediaAssets.id, photo: photoColumns }).from(mediaAssets).where(inArray(mediaAssets.id, wanted));
  return Object.fromEntries(rows.flatMap(({ id, photo }) => { const picture = toPhoto(photo); return picture ? [[id, picture]] : []; }));
}
