import "server-only";

import { getSettings, type Settings } from "@/server/settings";

export type SiteSettings = Settings<"general"> & Settings<"contact">;

export async function getSiteSettings(): Promise<SiteSettings> {
  const [general, contact] = await Promise.all([getSettings("general"), getSettings("contact")]);
  return { ...general, ...contact };
}
