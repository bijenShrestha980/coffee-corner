import { notFound, redirect } from "next/navigation";

import { requireStaffPage } from "@/auth/staff";
import { settingsPermissions } from "@/server/admin/site";

/** Goes to the first group the person may change. */
export default async function SettingsPage() {
  const staff = await requireStaffPage();
  const first = Object.entries(settingsPermissions).find(([, permission]) => staff.permissions.has(permission));
  if (!first) notFound();
  redirect(`/admin/settings/${first[0]}`);
}
