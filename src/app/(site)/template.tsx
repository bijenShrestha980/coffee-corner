import { ViewTransition } from "react";

/** A template remounts on navigation, which gives each page an enter and exit cross-fade. */
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return <ViewTransition>{children}</ViewTransition>;
}
