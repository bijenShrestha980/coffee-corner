"use server";

import { testEmail } from "@/emails/account";
import { gone, readId, staffAction } from "@/server/admin/action";
import { describeMedia } from "@/server/admin/media";
import { refreshSite } from "@/server/admin/refresh";
import { isSettingsGroup, savePageSection, saveSettingsGroup, settingsPermissions } from "@/server/admin/site";
import { logActivity } from "@/server/activity";
import { sendEmail } from "@/server/email";
import { getEmailBrand } from "@/server/email/brand";
import { AppError } from "@/server/errors";
import { deleteMedia } from "@/server/media";
import { enforceRateLimit } from "@/server/rate-limit";
import { getSettings } from "@/server/settings";

export async function savePageSectionAction(page: unknown, section: unknown, input: unknown) {
  return staffAction("pages.manage", async (staff) => {
    await savePageSection(page, section, input, staff);
    refreshSite();
  });
}

export async function saveSettingsAction(group: unknown, input: unknown) {
  if (!isSettingsGroup(group)) return { ok: false as const, message: gone().message, errors: {} };
  return staffAction(settingsPermissions[group], async (staff) => {
    await saveSettingsGroup(group, input, staff);
    refreshSite();
  });
}

/** Goes to the address that receives notices, so staff can see whether email works. */
export async function sendTestEmailAction() {
  return staffAction("system.manage", async (staff) => {
    await enforceRateLimit("test-email", staff.id, { max: 5, windowSeconds: 600 });
    const { notifyAddress } = await getSettings("email");
    const { ok } = await sendEmail({ to: notifyAddress, template: "test", content: testEmail(await getEmailBrand(), staff.name) });
    await logActivity({ actorId: staff.id, action: "settings.email_tested" });
    if (!ok) throw new AppError("unavailable", "The email could not be sent. The reason is in the list below.");
    return { to: notifyAddress };
  });
}

export async function describeMediaAction(id: unknown, input: unknown) {
  return staffAction("media.manage", async (staff) => {
    await describeMedia(readId(id), input, staff);
    refreshSite();
  });
}

/** Refused while the image is in use somewhere. */
export async function deleteMediaAction(id: unknown) {
  return staffAction("media.manage", async (staff) => {
    await deleteMedia(readId(id), staff.id);
    refreshSite();
  });
}
