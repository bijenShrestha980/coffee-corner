"use client";

import { type ErrorPageProps, ErrorScreen } from "@/components/site/error-screen";

/** For the sign-in pages, and when a header, footer or admin menu fails. */
export default function AppError({ retry }: ErrorPageProps) {
  return (
    <main>
      <ErrorScreen retry={retry} />
    </main>
  );
}
