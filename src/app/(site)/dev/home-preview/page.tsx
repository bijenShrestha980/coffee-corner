import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { HomePage } from "@/features/home/home-page";
import type { HomeCollections, Photo } from "@/features/home/types";
import { getHomeContent } from "@/server/content/home";

export const metadata: Metadata = { title: "Homepage preview", robots: { index: false } };

const sample = (from: string, to: string): Photo => ({
  src: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1200"><rect width="800" height="1200" fill="${from}"/><circle cx="420" cy="560" r="300" fill="${to}"/></svg>`)}`,
  alt: "Sample picture",
});
const a = sample("#c5ac94", "#53302a");
const b = sample("#65443d", "#d9c5b4");
const c = sample("#9e734d", "#ece1d6");

/** Sample entries for checking layout. Never shown in production. */
const samples: HomeCollections = {
  courses: [
    { slug: "sample-one", title: "Sample course one", summary: "A short sample summary, about as long as a real one would be.", duration: "Sample duration", cover: a },
    { slug: "sample-two", title: "Sample course with a longer title", summary: "A short sample summary.", duration: null, cover: b },
    { slug: "sample-three", title: "Sample course three", summary: "This one has no photograph yet, so the flat bean is shown.", duration: "Sample duration", cover: null },
  ],
  statistics: [
    { id: "1", label: "Sample statistic", value: 1234 },
    { id: "2", label: "Another sample", value: 12 },
    { id: "3", label: "Third sample", value: 95, suffix: "%" },
  ],
  testimonials: [
    { id: "1", name: "Sample student", quote: "A sample testimonial, long enough to show how a real one would wrap over several lines on the page.", course: "Sample course one", photo: b },
    { id: "2", name: "Another student", quote: "A shorter sample without a photograph.", course: null, photo: null },
  ],
  gallery: [a, b, c, a, b].map((photo, i) => ({ ...photo, id: String(i) })),
  stories: [
    { id: "1", href: "/news/sample", kind: "News", title: "Sample announcement headline", publishedAt: "2026-12-20T06:00:00Z" },
    { id: "2", href: "/blog/sample", kind: "Blog", title: "Sample article with a headline that runs a little longer than usual", publishedAt: "2026-12-12T06:00:00Z" },
  ],
};

export default async function HomePreview() {
  if (process.env.NODE_ENV === "production") notFound();
  return <HomePage content={await getHomeContent()} collections={samples} />;
}
