import type { z } from "zod";

import { aboutDefaults } from "./about/defaults";
import { aboutSchemas } from "./about/schema";
import { homeDefaults } from "./home/defaults";
import { homeSchemas } from "./home/schema";
import { privacyDefaults, termsDefaults } from "./legal/defaults";
import { legalSchemas } from "./legal/schema";

/** Every page whose text staff can edit, with the shape of each section and its first version. */
export const pages = {
  home: { schemas: homeSchemas, defaults: homeDefaults },
  about: { schemas: aboutSchemas, defaults: aboutDefaults },
  privacy: { schemas: legalSchemas, defaults: privacyDefaults },
  terms: { schemas: legalSchemas, defaults: termsDefaults },
} satisfies Record<string, { schemas: Record<string, z.ZodType>; defaults: Record<string, unknown> }>;

export type PageKey = keyof typeof pages;
export type PageContent<P extends PageKey> = { [S in keyof (typeof pages)[P]["schemas"]]: z.output<(typeof pages)[P]["schemas"][S]> | null };
