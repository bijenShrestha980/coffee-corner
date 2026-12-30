import type { HomeContent } from "./schema";

export type { HomeContent } from "./schema";
/** A hidden or unwritten section is null. */
export type VisibleContent<Content> = { [Section in keyof Content]: Content[Section] | null };
export type Cta = HomeContent["hero"]["primary"];
export type Photo = { src: string; alt: string; width?: number; height?: number };
export type StoryStep = HomeContent["story"]["steps"][number];

export type CoursePreview = {
  slug: string;
  title: string;
  summary: string;
  duration: string | null;
  cover: Photo | null;
};
export type Statistic = { id: string; label: string; value: number; suffix?: string };
export type Testimonial = { id: string; name: string; quote: string; course: string | null; photo: Photo | null };
export type GalleryPhoto = Photo & { id: string };
export type StoryPreview = { id: string; href: string; kind: "News" | "Blog"; title: string; publishedAt: string };

/** Lists managed in the admin. A section with no entries is not rendered. */
export type HomeCollections = {
  courses: CoursePreview[];
  statistics: Statistic[];
  testimonials: Testimonial[];
  gallery: GalleryPhoto[];
  stories: StoryPreview[];
};
