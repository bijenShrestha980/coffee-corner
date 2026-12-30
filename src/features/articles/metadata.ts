import type { Metadata } from "next";

import type { getArticle } from "@/server/content/articles";
import { shareTags } from "@/server/content/metadata";

export async function articleMetadata(article: Awaited<ReturnType<typeof getArticle>>): Promise<Metadata> {
  if (!article) return { title: "Page not found" };
  const title = article.seoTitle ?? article.title;
  const description = (article.seoDescription ?? article.excerpt) || undefined;
  return {
    title,
    description,
    openGraph: await shareTags({
      type: "article",
      title,
      description,
      publishedTime: article.publishedAt.toISOString(),
      modifiedTime: article.updatedAt.toISOString(),
      image: article.cover?.src,
    }),
  };
}
