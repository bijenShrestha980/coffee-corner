import { z } from "zod";

import { cta, line, paragraph, photo, point } from "../content-parts";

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

export type HomeContent = { [S in keyof typeof homeSchemas]: z.output<(typeof homeSchemas)[S]> };
