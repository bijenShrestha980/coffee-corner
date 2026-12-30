import "server-only";

import { and, desc, eq, inArray, isNull, lte, sql } from "drizzle-orm";

import { db } from "@/db";
import { blogCategories, blogPosts, blogPostTags, blogTags, mediaAssets, newsCategories, newsPosts, users } from "@/db/schema";
import { cleanRichText, readingMinutes } from "@/server/rich-text";
import { photoColumns, toPhoto } from "./photos";

export type ArticleKind = "blog" | "news";

// Both pairs of tables have the same columns, which TypeScript cannot see by itself.
const tables = {
  blog: { posts: blogPosts, categories: blogCategories },
  news: { posts: newsPosts as unknown as typeof blogPosts, categories: newsCategories as unknown as typeof blogCategories },
};

/** Published, not deleted, and its date has come. A post with a later date appears by itself when the time arrives. */
const isPublic = (posts: typeof blogPosts) => and(eq(posts.status, "published"), isNull(posts.deletedAt), lte(posts.publishedAt, sql`now()`));

type Tag = { name: string; slug: string };

export async function listArticles(kind: ArticleKind, limit = 200) {
  const { posts, categories } = tables[kind];
  const rows = await db
    .select({
      id: posts.id,
      slug: posts.slug,
      title: posts.title,
      excerpt: posts.excerpt,
      publishedAt: posts.publishedAt,
      updatedAt: posts.updatedAt,
      isFeatured: posts.isFeatured,
      category: { name: categories.name, slug: categories.slug },
      cover: photoColumns,
    })
    .from(posts)
    .leftJoin(categories, eq(categories.id, posts.categoryId))
    .leftJoin(mediaAssets, eq(mediaAssets.id, posts.coverId))
    .where(isPublic(posts))
    .orderBy(desc(posts.publishedAt), desc(posts.id))
    .limit(limit);
  const tags = kind === "blog" ? await tagsOf(rows.map(({ id }) => id)) : new Map<string, Tag[]>();
  return rows.map((row) => ({ ...row, publishedAt: row.publishedAt!, cover: toPhoto(row.cover), tags: tags.get(row.id) ?? [] }));
}
export type ArticleSummary = Awaited<ReturnType<typeof listArticles>>[number];

export async function getArticle(kind: ArticleKind, slug: string) {
  const { posts, categories } = tables[kind];
  const [row] = await db
    .select({ post: posts, author: users.name, category: { name: categories.name, slug: categories.slug }, cover: photoColumns })
    .from(posts)
    .leftJoin(users, eq(users.id, posts.authorId))
    .leftJoin(categories, eq(categories.id, posts.categoryId))
    .leftJoin(mediaAssets, eq(mediaAssets.id, posts.coverId))
    .where(and(eq(posts.slug, slug), isPublic(posts)));
  if (!row) return null;
  const { post } = row;
  const tags = kind === "blog" ? ((await tagsOf([post.id])).get(post.id) ?? []) : [];
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    body: cleanRichText(post.body),
    minutes: readingMinutes(post.body),
    publishedAt: post.publishedAt!,
    updatedAt: post.updatedAt,
    seoTitle: post.seoTitle,
    seoDescription: post.seoDescription,
    author: row.author,
    category: row.category,
    cover: toPhoto(row.cover),
    tags,
  };
}

/** Other articles to read next: shared tags and category first, then the newest. */
export async function listRelated(kind: ArticleKind, article: { id: string; category: Tag | null; tags: Tag[] }) {
  const others = (await listArticles(kind, 60)).filter(({ id }) => id !== article.id);
  const slugs = new Set(article.tags.map(({ slug }) => slug));
  const score = (other: ArticleSummary) => other.tags.filter(({ slug }) => slugs.has(slug)).length * 2 + (article.category && other.category?.slug === article.category.slug ? 1 : 0);
  return others.sort((a, b) => score(b) - score(a)).slice(0, 3);
}

async function tagsOf(postIds: string[]) {
  const map = new Map<string, Tag[]>();
  if (postIds.length === 0) return map;
  const rows = await db
    .select({ postId: blogPostTags.postId, name: blogTags.name, slug: blogTags.slug })
    .from(blogPostTags)
    .innerJoin(blogTags, eq(blogTags.id, blogPostTags.tagId))
    .where(inArray(blogPostTags.postId, postIds))
    .orderBy(blogTags.name);
  for (const { postId, name, slug } of rows) map.set(postId, [...(map.get(postId) ?? []), { name, slug }]);
  return map;
}
