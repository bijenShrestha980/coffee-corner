import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { ArticlePage } from "@/features/articles/article-page";
import { articleMetadata } from "@/features/articles/metadata";
import { getArticle, listArticles, listRelated } from "@/server/content/articles";
import { getSiteSettings } from "@/server/content/site";

export const revalidate = 300;
const loadArticle = cache((slug: string) => getArticle("news", slug));

export async function generateStaticParams() {
  return (await listArticles("news", 50)).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/news/[slug]">): Promise<Metadata> {
  return articleMetadata(await loadArticle((await params).slug));
}

export default async function Page({ params }: PageProps<"/news/[slug]">) {
  const article = await loadArticle((await params).slug);
  if (!article) notFound();
  const [related, settings] = await Promise.all([listRelated("news", article), getSiteSettings()]);
  return <ArticlePage kind="news" article={article} related={related} siteName={settings.name} />;
}
