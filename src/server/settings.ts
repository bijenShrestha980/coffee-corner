import "server-only";

import { eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { websiteSettings } from "@/db/schema";
import { logActivity } from "./activity";

const line = (max: number) => z.string().trim().min(1).max(max);

function isTimeZone(value: string) {
  try {
    return Boolean(new Intl.DateTimeFormat("en", { timeZone: value }));
  } catch {
    return false;
  }
}

/** Each group has a complete set of defaults, so the site works before anyone has opened the settings page. */
export const settingsSchemas = {
  general: z.object({
    name: line(80).default("Coffee Corner"),
    description: line(300).default("Café and barista school in Chabahil, Kathmandu. Practical training in espresso, milk and latte art."),
  }),
  contact: z.object({
    address: line(200).default("Chabahil, Kathmandu, Nepal"),
    email: z.email().default("33coffeecorner@gmail.com"),
    /** Null until the school confirms it. The site hides empty details instead of showing dummies. */
    phone: line(40).nullable().default(null),
    /** What to look up on Google Maps. The address is used when this is empty. */
    mapQuery: line(200).nullable().default(null),
    social: z.array(z.object({ label: line(40), href: z.url({ protocol: /^https$/ }) })).default([]),
  }),
  hours: z.object({
    /** Opening hours as shown to visitors, such as "Sunday to Friday" and "9 am to 6 pm". Hidden while empty. */
    rows: z.array(z.object({ days: line(60), time: line(60) })).max(10).default([]),
  }),
  appointments: z.object({
    timeZone: z.string().refine(isTimeZone, "Unknown time zone").default("Asia/Kathmandu"),
    /** The soonest a visitor may book, counted from now. */
    minNoticeHours: z.number().int().min(0).max(720).default(12),
    maxDaysAhead: z.number().int().min(1).max(180).default(30),
    /** Off: every request waits for staff to approve it. */
    autoConfirm: z.boolean().default(false),
  }),
  email: z.object({
    /** Who hears about new enquiries and appointments. */
    notifyAddress: z.email().default("33coffeecorner@gmail.com"),
  }),
  notifications: z.object({
    pushOnInquiry: z.boolean().default(true),
    pushOnAppointment: z.boolean().default(true),
  }),
};

export type SettingsGroup = keyof typeof settingsSchemas;
export type Settings<G extends SettingsGroup> = z.output<(typeof settingsSchemas)[G]>;

export async function getSettings<G extends SettingsGroup>(group: G): Promise<Settings<G>> {
  const [row] = await db.select({ value: websiteSettings.value }).from(websiteSettings).where(eq(websiteSettings.key, group));
  const schema = settingsSchemas[group];
  const result = schema.safeParse(row?.value ?? {});
  if (!result.success) console.error(`Saved "${group}" settings are not valid, so the defaults are used.`);
  return (result.success ? result.data : schema.parse({})) as Settings<G>;
}

/** The caller checks permission first, and refreshes the public pages afterwards. */
export async function saveSettings<G extends SettingsGroup>(group: G, value: z.input<(typeof settingsSchemas)[G]>, staffId: string) {
  const parsed = settingsSchemas[group].parse(value);
  await db.transaction(async (tx) => {
    await tx
      .insert(websiteSettings)
      .values({ key: group, value: parsed, updatedBy: staffId })
      .onConflictDoUpdate({ target: websiteSettings.key, set: { value: parsed, updatedBy: staffId, updatedAt: new Date() } });
    await logActivity({ actorId: staffId, action: "settings.changed", entity: { type: "settings", id: group } }, tx);
  });
}
