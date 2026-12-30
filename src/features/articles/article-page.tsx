import Image from "next/image";
import Link from "next/link";

import { JsonLd } from "@/components/site/json-ld";
import { RichText } from "@/components/site/rich-text";
import { env } from "@/env";
import { formatDate } from "@/lib/dates";
import type { ArticleKind, ArticleSummary, getArticle } from "@/server/content/articles";
import { ArticleCard } from "./article-index";
import { ShareLinks } from "./share-links";

type Article = NonNullable<Awaited<ReturnType<typeof getArticle>>>;

export function ArticlePage({ kind, article, related, siteName }: { kind: ArticleKind; article: Article; related: ArticleSummary[]; siteName: string }) {
  const url = `${env.BETTER_AUTH_URL}/${kind}/${article.slug}`;
  const index = kind === "blog" ? "Blog" : "News";
  return (
    <>
      <JsonLd
        data={{
          "@type": kind === "blog" ? "BlogPosting" : "NewsArticle",
          headline: article.title,
          description: article.excerpt || undefined,
          datePublished: article.publishedAt.toISOString(),
          dateModified: article.updatedAt.toISOString(),
          image: article.cover ? new URL(article.cover.src, env.BETTER_AUTH_URL).href : undefined,
          author: article.author ? { "@type": "Person", name: article.author } : { "@type": "Organization", name: siteName },
          publisher: { "@type": "Organization", name: siteName },
          mainEntityOfPage: url,
        }}
      />
      <article>
        <header className="gutter bg-espresso pt-[clamp(8.5rem,14vw,12rem)] pb-[clamp(3rem,6vw,5rem)] text-white">
          <Link href={`/${kind}`} className="inline-block py-1 text-caramel-200 underline-offset-4 hover:underline">
            {index}
          </Link>
          <h1 className="mt-4 max-w-[17em] text-[clamp(2.1rem,4.8vw,4.2rem)] leading-[1.05] font-semibold tracking-[-0.04em]">{article.title}</h1>
          <p className="mt-7 text-caramel-100">
            <time dateTime={article.publishedAt.toISOString()}>{formatDate(article.publishedAt)}</time>
            {article.author && `, by ${article.author}`}
            {`, ${article.minutes} minute read`}
          </p>
        </header>
        {article.cover && (
          <div className="relative aspect-[4/3] max-h-[80svh] w-full overflow-hidden bg-caramel-200 sm:aspect-[2/1]">
            <Image src={article.cover.src} alt={article.cover.alt} fill sizes="100vw" preload className="object-cover" />
          </div>
        )}
        <div className="gutter section">
          <div className="mx-auto max-w-[68ch]">
            {article.excerpt && <p className="mb-10 text-[1.35rem] leading-relaxed font-medium">{article.excerpt}</p>}
            <RichText cleanHtml={article.body} className="text-[1.125rem] leading-[1.75]" />
            {(article.category || article.tags.length > 0) && (
              <ul aria-label="Topics" className="mt-12 flex flex-wrap gap-x-6 gap-y-1">
                {[...(article.category ? [{ ...article.category, show: article.category.slug }] : []), ...article.tags.map((tag) => ({ ...tag, show: `tag-${tag.slug}` }))].map((topic) => (
                  <li key={topic.show}>
                    <Link href={`/${kind}?show=${topic.show}`} className="inline-block py-1.5 text-caramel underline underline-offset-4 hover:decoration-2">
                      {topic.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <ShareLinks url={url} title={article.title} />
          </div>
        </div>
      </article>
      {related.length > 0 && (
        <section className="gutter section bg-caramel-100">
          <h2 className="text-[clamp(1.8rem,3vw,2.6rem)] leading-tight tracking-[-0.03em]">{kind === "blog" ? "Read next" : "More news"}</h2>
          <ul className="mt-10 grid gap-x-[4vw] gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((other) => (
              <li key={other.id}>
                <ArticleCard kind={kind} article={other} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
