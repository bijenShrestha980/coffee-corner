import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { pageSections } from "@/db/schema";
import { homeDefaults } from "@/features/home/defaults";
import { type HomeSection, homeSchemas, type VisibleHomeContent } from "@/features/home/schema";
import type { HomeCollections } from "@/features/home/types";

export async function getHomeContent(): Promise<VisibleHomeContent> {
  const rows = await db.select().from(pageSections).where(eq(pageSections.page, "home"));
  const saved = new Map(rows.map((row) => [row.section, row]));

  const entries = (Object.keys(homeSchemas) as HomeSection[]).map((section) => {
    const row = saved.get(section);
    if (row && !row.isVisible) return [section, null];
    if (!row) return [section, homeDefaults[section]];
    const result = homeSchemas[section].safeParse(row.content);
    if (!result.success) console.error(`Homepage section "${section}" has invalid content, so the default text is shown.`);
    return [section, result.success ? result.data : homeDefaults[section]];
  });
  return Object.fromEntries(entries) as VisibleHomeContent;
}

/** Empty until Phase 4 connects these lists: we do not show invented courses, numbers or testimonials. */
export async function getHomeCollections(): Promise<HomeCollections> {
  return { courses: [], statistics: [], testimonials: [], gallery: [], stories: [] };
}
