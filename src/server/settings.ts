import "server-only";

import { eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { websiteSettings } from "@/db/schema";
import { href } from "@/features/content-parts";
import { seoPages } from "@/features/seo-pages";
import { logActivity } from "./activity";

const line = (max: number) => z.string().trim().min(1, "Fill this in.").max(max, `Use at most ${max} characters.`);
/** An uploaded image. Its size is kept so that pages do not jump while it loads. */
const picture = z.object({ src: z.string().max(500), alt: z.string().max(300), width: z.number().int().positive(), height: z.number().int().positive() });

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
    /** For dark backgrounds, which is where the logo always stands. The Coffee Corner files are used while this is empty. */
    logo: picture.nullable().default(null),
  }),
  footer: z.object({
    /** A short text under the logo. */
    text: line(300).nullable().default(null),
    links: z.array(z.object({ label: line(40), href })).max(12).default([]),
    /** Shown after the year. The website name is used when this is empty. */
    copyright: line(120).nullable().default(null),
  }),
  seo: z.object({
    /** Title of the homepage in search results and browser tabs. */
    homeTitle: line(120).nullable().default(null),
    /** Used on pages that have no description of their own. */
    description: line(300).nullable().default(null),
    /** Shown when a page is shared. The built-in Coffee Corner picture is used while this is empty. */
    shareImage: picture.nullable().default(null),
    /** Titles and descriptions for single pages. Empty ones keep the built-in text. */
    pages: z.partialRecord(z.enum(seoPages), z.object({ title: line(120).nullable(), description: line(300).nullable() })).default({}),
  }),
  contact: z.object({
    address: line(200).default("Chabahil, Kathmandu, Nepal"),
    email: z.email("Enter an email address like name@example.com.").default("33coffeecorner@gmail.com"),
    /** Null until the school confirms it. The site hides empty details instead of showing dummies. */
    phone: line(40).nullable().default(null),
    /** What to look up on Google Maps. The address is used when this is empty. */
    mapQuery: line(200).nullable().default(null),
    social: z.array(z.object({ label: line(40), href: z.url({ protocol: /^https$/, error: "Use a full address that starts with https://" }) })).max(12).default([]),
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
    notifyAddress: z.email("Enter an email address like name@example.com.").default("33coffeecorner@gmail.com"),
  }),
  notifications: z.object({
    emailOnInquiry: z.boolean().default(true),
    emailOnAppointment: z.boolean().default(true),
    pushOnInquiry: z.boolean().default(true),
    pushOnAppointment: z.boolean().default(true),
    /** When a colleague publishes a course, blog post or news. */
    pushOnPublish: z.boolean().default(false),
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
