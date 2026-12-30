import "server-only";

import type { Metadata } from "next";

import type { SeoPage } from "@/features/seo-pages";
import { getSettings } from "@/server/settings";

/** What other sites show when a page is shared. A page that sets its own has to repeat the shared parts, because Next.js does not merge them. */
export async function shareTags(own: { title?: string; description?: string; image?: string } & Pick<ArticleTags, "type" | "publishedTime" | "modifiedTime"> = {}): Promise<Metadata["openGraph"]> {
  const { image, ...rest } = own;
  const [{ name }, { shareImage }] = await Promise.all([getSettings("general"), getSettings("seo")]);
  const fallback = shareImage ? { url: shareImage.src, width: shareImage.width, height: shareImage.height, alt: shareImage.alt } : { url: "/brand/share.png", width: 1200, height: 630, alt: "Coffee Corner, café and barista school" };
  return { type: "website", siteName: name, locale: "en", images: [image ?? fallback], ...rest };
}

type ArticleTags = { type?: "article"; publishedTime?: string; modifiedTime?: string };

/** The text set in the admin, or the built-in text for the parts that are empty. */
export async function pageMetadata(page: SeoPage, builtIn: { title: string; description: string }): Promise<Metadata> {
  const own = (await getSettings("seo")).pages[page];
  return { title: own?.title ?? builtIn.title, description: own?.description ?? builtIn.description };
}
