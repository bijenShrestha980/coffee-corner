import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";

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
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
    title: { default: `${settings.name} | Barista school in Kathmandu`, template: `%s | ${settings.name}` },
    description: settings.description,
    openGraph: { siteName: settings.name, type: "website", locale: "en" },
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
