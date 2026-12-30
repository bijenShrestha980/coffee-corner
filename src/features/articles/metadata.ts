import type { Metadata } from "next";

import type { getArticle } from "@/server/content/articles";

export function articleMetadata(article: Awaited<ReturnType<typeof getArticle>>): Metadata {
  if (!article) return { title: "Page not found" };
  const title = article.seoTitle ?? article.title;
  const description = (article.seoDescription ?? article.excerpt) || undefined;
  return {
    title,
    description,
    openGraph: {
      type: "article",
      title,
      description,
      publishedTime: article.publishedAt.toISOString(),
      modifiedTime: article.updatedAt.toISOString(),
      ...(article.cover && { images: [article.cover.src] }),
    },
  };
}
