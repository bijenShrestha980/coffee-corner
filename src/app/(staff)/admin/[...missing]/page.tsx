import { notFound } from "next/navigation";

import { requireStaffPage } from "@/auth/staff";

/** Unknown admin addresses. Handled here so the reply is made per request and keeps the strict script policy. */
export default async function MissingAdminPage() {
  await requireStaffPage();
  notFound();
}
