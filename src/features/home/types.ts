export type Cta = { label: string; href: string };
export type Photo = { src: string; alt: string };

export type HomeContent = {
  hero: { title: string; intro: string; primary: Cta; secondary: Cta };
  /** The first photo is shown large, the second overlaps it. */
  intro: { title: string; body: string; link: Cta; photos: Photo[] };
  story: { title: string; steps: [StoryStep, StoryStep, StoryStep] };
  studio: { title: string; body: string };
  reasons: { title: string; items: { title: string; body: string }[]; photo: Photo | null };
  certificate: { title: string; body: string; link: Cta; photo: Photo };
  closing: { title: string; body: string; primary: Cta; secondary: Cta };
};
export type StoryStep = { title: string; body: string };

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
