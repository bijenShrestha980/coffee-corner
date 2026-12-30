import "server-only";

import { eq } from "drizzle-orm";
import { z } from "zod";

import type { Permission } from "@/auth/permissions";
import type { Staff } from "@/auth/staff";
import { db } from "@/db";
import { pageSections, users } from "@/db/schema";
import { type PageKey, pages } from "@/features/pages";
import { logActivity } from "@/server/activity";
import { AppError } from "@/server/errors";
import { cleanRichText, isOwnImage } from "@/server/rich-text";
import { saveSettings, type SettingsGroup, settingsSchemas } from "@/server/settings";
import { gone, InvalidInput, parseInput } from "./action";

export const isPageKey = (value: unknown): value is PageKey => typeof value === "string" && Object.hasOwn(pages, value);

/** Every section of a page as staff see it: hidden ones included, and unwritten ones with null. */
export async function getEditablePage(page: PageKey) {
  const rows = await db.select({ section: pageSections, editor: users.name }).from(pageSections).leftJoin(users, eq(users.id, pageSections.updatedBy)).where(eq(pageSections.page, page));
  const saved = new Map(rows.map((row) => [row.section.section, row]));
  const defaults: Record<string, unknown> = pages[page].defaults;
  return Object.keys(pages[page].schemas).map((section) => {
    const row = saved.get(section);
    return {
      section,
      content: (row?.section.content ?? defaults[section] ?? null) as Record<string, unknown> | null,
      isVisible: row?.section.isVisible ?? true,
      updatedAt: row && row.section.updatedBy ? row.section.updatedAt : null,
      editor: row?.editor ?? null,
    };
  });
}

export async function savePageSection(page: unknown, section: unknown, input: unknown, staff: Staff) {
  if (!isPageKey(page) || typeof section !== "string" || !Object.hasOwn(pages[page].schemas, section)) throw gone();
  const schema = (pages[page].schemas as Record<string, z.ZodType<Record<string, unknown>>>)[section]!;
  const { isVisible } = parseInput(z.object({ isVisible: z.boolean() }), input);
  const content = parseInput(schema, input);
  if (page === "privacy" || page === "terms") content.body = cleanRichText(String(content.body));
  assertOwnImages(content);
  await db.transaction(async (tx) => {
    const values = { content, isVisible, updatedBy: staff.id };
    await tx
      .insert(pageSections)
      .values({ page, section, ...values })
      .onConflictDoUpdate({ target: [pageSections.page, pageSections.section], set: { ...values, updatedAt: new Date() } });
    await logActivity({ actorId: staff.id, action: "page.updated", entity: { type: "page", id: page }, details: { section } }, tx);
  });
}

/** The site only shows images from its own library. Anything else would break the page. */
function assertOwnImages(value: unknown, path: string[] = []) {
  if (!value || typeof value !== "object") return;
  for (const [key, item] of Object.entries(value)) {
    if (key === "src" && !isOwnImage(String(item))) throw new InvalidInput({ [path.join(".")]: "Choose an image from the library." });
    assertOwnImages(item, [...path, key]);
  }
}

/** Email, notification and search settings are for Super Admins. The rest is day-to-day information. */
export const settingsPermissions: Record<SettingsGroup, Permission> = {
  general: "settings.manage",
  contact: "settings.manage",
  hours: "settings.manage",
  footer: "settings.manage",
  appointments: "settings.manage",
  seo: "system.manage",
  email: "system.manage",
  notifications: "system.manage",
};
export const isSettingsGroup = (value: unknown): value is SettingsGroup => typeof value === "string" && Object.hasOwn(settingsPermissions, value);

export async function saveSettingsGroup(group: SettingsGroup, input: unknown, staff: Staff) {
  if (!staff.permissions.has(settingsPermissions[group])) throw new AppError("forbidden", "Your role does not allow this.");
  const value = parseInput(settingsSchemas[group] as z.ZodType<Record<string, unknown>>, input);
  assertOwnImages(value);
  await saveSettings(group, value as never, staff.id);
}
