import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";

import { env } from "@/env";
import { getSiteSettings } from "@/server/content/site";

import "./globals.css";

const poppins = Poppins({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-poppins",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    metadataBase: new URL(env.BETTER_AUTH_URL),
    title: { default: `${settings.name} | Barista school in Kathmandu`, template: `%s | ${settings.name}` },
    description: settings.description,
    alternates: { canonical: "./" },
    openGraph: { siteName: settings.name, type: "website", locale: "en" },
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
