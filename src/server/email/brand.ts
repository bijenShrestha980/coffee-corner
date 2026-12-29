import "server-only";

import type { EmailBrand } from "@/emails/account";
import { env } from "@/env";
import { getSettings } from "@/server/settings";

/** The school's details as they appear in every email. */
export async function getEmailBrand(): Promise<EmailBrand> {
  const [general, contact] = await Promise.all([getSettings("general"), getSettings("contact")]);
  return { siteName: general.name, siteUrl: env.BETTER_AUTH_URL, address: contact.address };
}
