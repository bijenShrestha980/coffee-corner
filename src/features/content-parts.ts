import { z } from "zod";

/** Building blocks for editable page sections. */
export const line = z.string().trim().min(1).max(160);
export const paragraph = z.string().trim().min(1).max(600);
/** Several paragraphs, separated by empty lines. */
export const prose = z.string().trim().min(1).max(4000);

/** Pages on this site, or secure addresses elsewhere. Rules out "javascript:" links. */
export const href = z.string().regex(/^(\/(?!\/)|https:\/\/)/, "Start with / for a page on this site, or https://");
export const cta = z.object({ label: z.string().trim().min(1).max(40), href });
export const photo = z.object({ src: href, alt: z.string().trim().max(300) });
export const point = z.object({ title: line, body: paragraph });
