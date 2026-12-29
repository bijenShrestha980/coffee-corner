import { boolean, index, integer, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";
import { id, moment, seo, softDelete, timestamps } from "./columns";
import { publishStatus } from "./courses";
import { mediaAssets } from "./media";

const category = () => ({
  id: id(),
  name: text().notNull(),
  slug: text().notNull().unique(),
  ...timestamps,
});

/** An article is public when its status is "published" and publishedAt has passed. That is how scheduling works. */
const article = () => ({
  id: id(),
  slug: text().notNull().unique(),
  title: text().notNull(),
  excerpt: text().notNull().default(""),
  /** Sanitised HTML. */
  body: text().notNull().default(""),
  coverId: uuid().references(() => mediaAssets.id, { onDelete: "set null" }),
  authorId: uuid().references(() => users.id, { onDelete: "set null" }),
  status: publishStatus().notNull().default("draft"),
  publishedAt: moment(),
  isFeatured: boolean().notNull().default(false),
  ...seo,
  ...timestamps,
  ...softDelete,
});

export const blogCategories = pgTable("blog_categories", category());
export const blogTags = pgTable("blog_tags", category());
export const newsCategories = pgTable("news_categories", category());

export const blogPosts = pgTable(
  "blog_posts",
  { ...article(), categoryId: uuid().references(() => blogCategories.id, { onDelete: "set null" }) },
  (t) => [index().on(t.status, t.publishedAt), index().on(t.categoryId)],
);

export const blogPostTags = pgTable(
  "blog_post_tags",
  {
    postId: uuid()
      .notNull()
      .references(() => blogPosts.id, { onDelete: "cascade" }),
    tagId: uuid()
      .notNull()
      .references(() => blogTags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.postId, t.tagId] }), index().on(t.tagId)],
);

export const newsPosts = pgTable(
  "news_posts",
  { ...article(), categoryId: uuid().references(() => newsCategories.id, { onDelete: "set null" }) },
  (t) => [index().on(t.status, t.publishedAt), index().on(t.categoryId)],
);

export const galleryCategories = pgTable("gallery_categories", { ...category(), position: integer().notNull().default(0) });

export const galleryImages = pgTable(
  "gallery_images",
  {
    id: id(),
    mediaId: uuid()
      .notNull()
      .references(() => mediaAssets.id, { onDelete: "cascade" }),
    categoryId: uuid().references(() => galleryCategories.id, { onDelete: "set null" }),
    caption: text(),
    position: integer().notNull().default(0),
    isFeatured: boolean().notNull().default(false),
    ...timestamps,
  },
  (t) => [index().on(t.categoryId, t.position), index().on(t.mediaId)],
);
