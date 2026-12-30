import type { Metadata } from "next";

import { LegalPage } from "@/features/legal/legal-page";

export const revalidate = 300;
export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return <LegalPage page="privacy" />;
}
