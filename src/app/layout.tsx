import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";

import { env } from "@/env";
import { shareTags } from "@/server/content/metadata";
import { getSettings } from "@/server/settings";

import "./globals.css";

const poppins = Poppins({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-poppins",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const [general, seo] = await Promise.all([getSettings("general"), getSettings("seo")]);
  return {
    metadataBase: new URL(env.BETTER_AUTH_URL),
    title: { default: seo.homeTitle ?? `${general.name} | Barista school in Kathmandu`, template: `%s | ${general.name}` },
    description: seo.description ?? general.description,
    alternates: { canonical: "./" },
    openGraph: await shareTags(),
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { themeColor: "#431b16" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={poppins.variable}>
      <body>{children}</body>
    </html>
  );
}
