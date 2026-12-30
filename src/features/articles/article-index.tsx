import Image from "next/image";
import Link from "next/link";

import { FilterList } from "@/components/site/filter-list";
import { formatDate } from "@/lib/dates";
import { uniqueFilters } from "@/lib/filters";
import type { ArticleKind, ArticleSummary } from "@/server/content/articles";

/** Blog and news lists: one lead article, then the rest. */
export function ArticleIndex({ kind, articles }: { kind: ArticleKind; articles: ArticleSummary[] }) {
  const lead = articles.find(({ isFeatured }) => isFeatured) ?? articles[0]!;
  return (
    <>
      <LeadArticle kind={kind} article={lead} />
      {articles.length > 1 && (
        <section className="gutter section" aria-label={kind === "blog" ? "More articles" : "More news"}>
          <FilterList
            label={kind === "blog" ? "Filter articles" : "Filter news"}
            items={articles.map((article) => ({
              id: article.id,
              isLead: article === lead,
              filters: [...(article.category ? [article.category.slug] : []), ...article.tags.map(({ slug }) => `tag-${slug}`)],
              node: <ArticleCard kind={kind} article={article} />,
            }))}
            filters={uniqueFilters(articles.map(({ category }) => category))}
            hiddenFilters={uniqueFilters(articles.flatMap(({ tags }) => tags)).map(({ slug, name }) => ({ slug: `tag-${slug}`, name }))}
            pageSize={12}
            className="grid gap-x-[4vw] gap-y-14 sm:grid-cols-2 lg:grid-cols-3"
          />
        </section>
      )}
    </>
  );
}

function LeadArticle({ kind, article }: { kind: ArticleKind; article: ArticleSummary }) {
  return (
    <article className="group relative grid bg-caramel-100 lg:grid-cols-[1.25fr_1fr]">
      {article.cover && (
        <div className="relative aspect-[3/2] overflow-hidden bg-caramel-200 lg:aspect-auto lg:min-h-[32rem]">
          <Image src={article.cover.src} alt={article.cover.alt} fill sizes="(min-width: 1024px) 56vw, 100vw" preload className="object-cover transition-transform duration-700 ease-pour group-hover:scale-[1.03]" />
        </div>
      )}
      <div className="gutter self-center py-14 lg:px-[5vw]">
        <ArticleMeta article={article} />
        <h2 className="mt-3 text-[clamp(1.8rem,3.4vw,3rem)] leading-[1.1] tracking-[-0.035em]">
          <Link href={`/${kind}/${article.slug}`} className="decoration-2 underline-offset-[0.15em] after:absolute after:inset-0 group-hover:underline">
            {article.title}
          </Link>
        </h2>
        {article.excerpt && <p className="mt-5 max-w-[48ch] text-lead">{article.excerpt}</p>}
      </div>
    </article>
  );
}

export function ArticleCard({ kind, article }: { kind: ArticleKind; article: ArticleSummary }) {
  return (
    <article className="group relative">
      {article.cover && (
        <div className="relative mb-5 aspect-[3/2] overflow-hidden bg-caramel-200">
          <Image src={article.cover.src} alt={article.cover.alt} fill sizes="(min-width: 1024px) 29vw, (min-width: 640px) 45vw, 90vw" className="object-cover transition-transform duration-700 ease-pour group-hover:scale-[1.04]" />
        </div>
      )}
      <ArticleMeta article={article} />
      <h3 className="mt-1.5 text-title">
        <Link href={`/${kind}/${article.slug}`} className="underline-offset-4 after:absolute after:inset-0 group-hover:underline">
          {article.title}
        </Link>
      </h3>
      {article.excerpt && <p className="mt-2.5 max-w-[46ch]">{article.excerpt}</p>}
    </article>
  );
}

function ArticleMeta({ article }: { article: ArticleSummary }) {
  return (
    <p className="text-[0.9375rem] text-caramel">
      <time dateTime={article.publishedAt.toISOString()}>{formatDate(article.publishedAt)}</time>
      {article.category && `, ${article.category.name}`}
    </p>
  );
}
