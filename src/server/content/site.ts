import "server-only";

import { getSettings, type Settings } from "@/server/settings";

export type SiteSettings = Settings<"general"> & Settings<"contact"> & { hours: Settings<"hours">["rows"] };

export async function getSiteSettings(): Promise<SiteSettings> {
  const [general, contact, hours] = await Promise.all([getSettings("general"), getSettings("contact"), getSettings("hours")]);
  return { ...general, ...contact, hours: hours.rows };
}
