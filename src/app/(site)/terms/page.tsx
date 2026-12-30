import type { Metadata } from "next";

import { LegalPage } from "@/features/legal/legal-page";

export const revalidate = 300;
export const metadata: Metadata = { title: "Terms and conditions" };

export default function TermsPage() {
  return <LegalPage page="terms" />;
}
