import "server-only";

import { eq } from "drizzle-orm";
import type { z } from "zod";

import { db } from "@/db";
import { pageSections } from "@/db/schema";
import { type PageContent, type PageKey, pages } from "@/features/pages";

/** The saved text of a page. Hidden and unwritten sections are null. Damaged sections fall back to the first version. */
export async function getPageContent<P extends PageKey>(page: P): Promise<PageContent<P>> {
  const rows = await db.select().from(pageSections).where(eq(pageSections.page, page));
  const saved = new Map(rows.map((row) => [row.section, row]));
  const schemas: Record<string, z.ZodType> = pages[page].schemas;
  const defaults: Record<string, unknown> = pages[page].defaults;

  const entries = Object.entries(schemas).map(([section, schema]) => {
    const row = saved.get(section);
    if (row && !row.isVisible) return [section, null];
    if (!row) return [section, defaults[section] ?? null];
    const result = schema.safeParse(row.content);
    if (!result.success) console.error(`Section "${section}" of page "${page}" has invalid content, so the default is shown.`);
    return [section, result.success ? result.data : (defaults[section] ?? null)];
  });
  return Object.fromEntries(entries) as PageContent<P>;
}
