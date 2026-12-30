/** Every kind of record that shares the same create, edit, order and delete steps. See src/server/admin/records.ts. */
export const recordKinds = {
  course: { one: "course", many: "courses" },
  courseCategory: { one: "course category", many: "course categories" },
  instructor: { one: "instructor", many: "instructors" },
  testimonial: { one: "testimonial", many: "testimonials" },
  statistic: { one: "statistic", many: "statistics" },
  galleryImage: { one: "gallery photo", many: "gallery photos" },
  galleryCategory: { one: "gallery category", many: "gallery categories" },
  blogPost: { one: "blog post", many: "blog posts" },
  blogCategory: { one: "blog category", many: "blog categories" },
  blogTag: { one: "blog tag", many: "blog tags" },
  newsPost: { one: "news post", many: "news posts" },
  newsCategory: { one: "news category", many: "news categories" },
  appointmentType: { one: "appointment type", many: "appointment types" },
} as const;

export type RecordKind = keyof typeof recordKinds;
export const isRecordKind = (value: unknown): value is RecordKind => typeof value === "string" && Object.hasOwn(recordKinds, value);
