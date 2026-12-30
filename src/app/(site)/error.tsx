"use client";

import { type ErrorPageProps, ErrorScreen } from "@/components/site/error-screen";

/** Keeps the header and footer around the message. */
export default function SiteError({ retry }: ErrorPageProps) {
  return <ErrorScreen retry={retry} />;
}
