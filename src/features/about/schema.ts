import { z } from "zod";

import { cta, line, paragraph, photo, point, prose } from "../content-parts";

const textSection = z.object({ title: line, body: prose, photo: photo.nullable() });

export const aboutSchemas = {
  intro: z.object({ title: line, intro: paragraph }),
  story: textSection,
  philosophy: z.object({ title: line, body: paragraph, points: z.array(point).max(6) }),
  mission: z.object({ mission: paragraph, vision: paragraph }),
  history: textSection,
  facilities: textSection,
  instructors: z.object({ title: line, body: paragraph.nullable() }),
  closing: z.object({ title: line, body: paragraph, primary: cta, secondary: cta }),
};

export type AboutContent = { [S in keyof typeof aboutSchemas]: z.output<(typeof aboutSchemas)[S]> };
