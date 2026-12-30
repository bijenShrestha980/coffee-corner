/** Pages whose title and description in search results can be set in the admin. */
export const seoPages = ["about", "courses", "gallery", "news", "blog", "contact", "book"] as const;
export type SeoPage = (typeof seoPages)[number];
