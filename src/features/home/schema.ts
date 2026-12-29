import { z } from "zod";

const line = z.string().trim().min(1).max(160);
const paragraph = z.string().trim().min(1).max(600);

/** Pages on this site, or secure addresses elsewhere. Rules out "javascript:" links. */
const href = z.string().regex(/^(\/(?!\/)|https:\/\/)/, "Start with / for a page on this site, or https://");
const cta = z.object({ label: z.string().trim().min(1).max(40), href });
const photo = z.object({ src: href, alt: z.string().trim().max(300) });
const point = z.object({ title: line, body: paragraph });

/** The editable content of each homepage section, as stored in page_sections. */
export const homeSchemas = {
  hero: z.object({ title: line, intro: paragraph, primary: cta, secondary: cta }),
  /** The first photo is shown large, the second overlaps it. */
  intro: z.object({ title: line, body: paragraph, link: cta, photos: z.array(photo).max(2) }),
  story: z.object({ title: line, steps: z.tuple([point, point, point]) }),
  studio: z.object({ title: line, body: paragraph }),
  reasons: z.object({ title: line, items: z.array(point).min(1).max(6), photo: photo.nullable() }),
  certificate: z.object({ title: line, body: paragraph, link: cta, photo }),
  closing: z.object({ title: line, body: paragraph, primary: cta, secondary: cta }),
};

export type HomeSection = keyof typeof homeSchemas;
export type HomeContent = { [S in HomeSection]: z.output<(typeof homeSchemas)[S]> };
/** A hidden section is null. */
export type VisibleHomeContent = { [S in HomeSection]: HomeContent[S] | null };
