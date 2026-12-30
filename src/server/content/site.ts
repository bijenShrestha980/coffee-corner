import "server-only";

import { getSettings, type Settings } from "@/server/settings";

export type SiteSettings = Settings<"general"> & Settings<"contact"> & { hours: Settings<"hours">["rows"]; footer: Settings<"footer"> };

export async function getSiteSettings(): Promise<SiteSettings> {
  const [general, contact, hours, footer] = await Promise.all([getSettings("general"), getSettings("contact"), getSettings("hours"), getSettings("footer")]);
  return { ...general, ...contact, hours: hours.rows, footer };
}
