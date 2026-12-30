"use client";

import { type ErrorPageProps, ErrorScreen } from "@/components/site/error-screen";

import "./globals.css";

/** The last resort: replaces the whole document when the root layout itself fails. */
export default function GlobalError({ retry }: ErrorPageProps) {
  return (
    <html lang="en">
      <body>
        <title>Something went wrong</title>
        <main>
          <ErrorScreen retry={retry} />
        </main>
      </body>
    </html>
  );
}
