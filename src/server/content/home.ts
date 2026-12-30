import "server-only";

import { asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { courses, mediaAssets, statistics, testimonials } from "@/db/schema";
import type { HomeCollections } from "@/features/home/types";
import { listArticles } from "./articles";
import { listCourses } from "./courses";
import { listGallery } from "./gallery";
import { photoColumns, toPhoto } from "./photos";

/** The lists shown on the homepage. A section whose list is empty is left out. */
export async function getHomeCollections(): Promise<HomeCollections> {
  const [courseList, numbers, quotes, gallery, blog, news] = await Promise.all([
    listCourses({ featuredFirst: true, limit: 3 }),
    db.select().from(statistics).where(eq(statistics.isVisible, true)).orderBy(asc(statistics.position)).limit(4),
    db
      .select({ id: testimonials.id, name: testimonials.name, quote: testimonials.quote, course: courses.title, photo: photoColumns })
      .from(testimonials)
      .leftJoin(courses, eq(courses.id, testimonials.courseId))
      .leftJoin(mediaAssets, eq(mediaAssets.id, testimonials.photoId))
      .where(eq(testimonials.isVisible, true))
      .orderBy(asc(testimonials.position))
      .limit(12),
    listGallery({ featuredFirst: true, limit: 5 }),
    listArticles("blog", 4),
    listArticles("news", 4),
  ]);

  const stories = [...blog.map((post) => ({ ...post, kind: "Blog" as const, path: "blog" })), ...news.map((post) => ({ ...post, kind: "News" as const, path: "news" }))]
    .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
    .slice(0, 4)
    .map(({ id, kind, path, slug, title, publishedAt }) => ({ id, kind, title, href: `/${path}/${slug}`, publishedAt: publishedAt.toISOString() }));

  return {
    courses: courseList,
    statistics: numbers.map(({ id, label, value, suffix }) => ({ id, label, value, suffix: suffix ?? undefined })),
    testimonials: quotes.map((quote) => ({ ...quote, photo: toPhoto(quote.photo) })),
    gallery,
    stories,
  };
}
