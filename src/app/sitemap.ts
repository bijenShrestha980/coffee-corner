import type { MetadataRoute } from "next";

import { env } from "@/env";
import { listArticles } from "@/server/content/articles";
import { listCourseOptions } from "@/server/content/courses";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, blog, news] = await Promise.all([listCourseOptions(), listArticles("blog", 1000), listArticles("news", 1000)]);
  const page = (path: string, lastModified?: Date) => ({ url: `${env.BETTER_AUTH_URL}${path}`, lastModified });
  return [
    ...["/", "/courses", "/about", "/gallery", "/news", "/blog", "/contact", "/book", "/privacy", "/terms"].map((path) => page(path)),
    ...courses.map(({ slug }) => page(`/courses/${slug}`)),
    ...blog.map(({ slug, updatedAt }) => page(`/blog/${slug}`, updatedAt)),
    ...news.map(({ slug, updatedAt }) => page(`/news/${slug}`, updatedAt)),
  ];
}
