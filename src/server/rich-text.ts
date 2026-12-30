import "server-only";

import sanitizeHtml from "sanitize-html";

import { env } from "@/env";

/**
 * Keeps the formatting our editor offers and removes everything else, including scripts, styles and unknown
 * links. Run when content is saved and again when it is shown, so older or hand-edited rows are safe too.
 */
export function cleanRichText(html: string) {
  return sanitizeHtml(html, {
    allowedTags: ["p", "h2", "h3", "strong", "em", "s", "u", "a", "ul", "ol", "li", "blockquote", "br", "hr", "img", "figure", "figcaption"],
    allowedAttributes: { a: ["href", "rel", "target"], img: ["src", "alt", "width", "height", "loading"] },
    allowedSchemes: ["https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["https"] },
    allowProtocolRelative: false,
    exclusiveFilter: (frame) => frame.tag === "img" && !isOwnImage(frame.attribs.src),
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: { href: attribs.href ?? "", ...(attribs.href?.startsWith("https://") && { rel: "noopener noreferrer", target: "_blank" }) },
      }),
      img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy" } }),
    },
  });
}

export function isOwnImage(src = "") {
  return Boolean(env.MEDIA_URL && src.startsWith(`${env.MEDIA_URL}/media/`)) || src.startsWith("/api/local-storage/media/") || src.startsWith("/images/");
}

export function plainText(html: string) {
  return sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} }).replace(/\s+/g, " ").trim();
}

/** Whole minutes at 200 words a minute. */
export const readingMinutes = (html: string) => Math.max(1, Math.round(plainText(html).split(" ").length / 200));
