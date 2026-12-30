import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

import { eq, inArray, like } from "drizzle-orm";
import sharp from "sharp";

import { requireStorage } from "@/server/storage";
import { db } from ".";
import {
  appointmentAvailability,
  appointments,
  appointmentTypes,
  blogCategories,
  blogPosts,
  blogPostTags,
  blogTags,
  courseCategories,
  courseImages,
  courseInstructors,
  courses,
  galleryCategories,
  galleryImages,
  instructors,
  mediaAssets,
  newsCategories,
  newsPosts,
  statistics,
  testimonials,
} from "./schema";

/* Used by `pnpm sample:add` and the browser tests. Fixed ids make it possible to remove exactly these rows. */
const prefix = "5a3b1e00-0000-4000-8000-";
const id = (n: number) => `${prefix}${String(n).padStart(12, "0")}`;
const ids = (from: number, count: number) => Array.from({ length: count }, (_, i) => id(from + i));
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

const pictures = [
  { file: "mug", alt: "White Coffee Corner mug on a woven cloth" },
  { file: "apron", alt: "Brown leather Coffee Corner apron" },
  { file: "lanyard", alt: "Dark brown Coffee Corner lanyard" },
  { file: "certificate", alt: "Coffee Corner certificate in a leather folder" },
];
const cuts = ["whole", "tall", "square"] as const;
const mediaIds = ids(1, pictures.length * cuts.length);
const picture = (n: number) => mediaIds[n % mediaIds.length]!;

const text = `<p>This is sample text. It shows how an article looks with a few paragraphs, a heading and a list. Replace it with your own words.</p>
<h2>A sample heading</h2>
<p>Paragraphs stay narrow so that long articles are easy to read. A link looks like <a href="/courses">this one</a>.</p>
<ul><li>First sample point</li><li>Second sample point</li><li>Third sample point</li></ul>
<blockquote>A quotation stands out from the text around it.</blockquote>
<p>The last paragraph of the sample.</p>`;

export async function addSampleContent() {
  await removeSampleContent();
  const media = await savePictures();

  await db.transaction(async (tx) => {
    await tx.insert(mediaAssets).values(media);
    await tx.insert(courseCategories).values([
      { id: id(100), name: "Sample foundation", slug: "sample-foundation" },
      { id: id(101), name: "Sample advanced", slug: "sample-advanced", position: 1 },
    ]);
    await tx.insert(instructors).values([
      { id: id(110), name: "Sample instructor one", slug: "sample-instructor-one", jobTitle: "Sample job title", bio: "Two or three sentences about experience and what this person teaches.", photoId: picture(4) },
      { id: id(111), name: "Sample instructor two", slug: "sample-instructor-two", jobTitle: "Sample job title", bio: "This person has no photograph yet, so the plain bean is shown.", position: 1 },
    ]);
    await tx.insert(courses).values([
      {
        id: id(120),
        slug: "sample-complete-course",
        title: "Sample course with every detail",
        summary: "A short summary, about as long as a real one would be.",
        description: text,
        categoryId: id(100),
        coverId: picture(1),
        duration: "Sample length",
        level: "beginner" as const,
        schedule: "Sample schedule",
        curriculum: ["one", "two", "three"].map((n) => ({ title: `Sample module ${n}`, topics: ["A sample topic", "Another sample topic"] })),
        outcomes: ["A sample outcome", "Another sample outcome", "One more sample outcome"],
        requirements: ["A sample requirement"],
        position: 1,
        isFeatured: true,
      },
      { id: id(121), slug: "sample-short-course", title: "Sample short course", summary: "This one has fewer details, so its page is shorter.", categoryId: id(101), coverId: picture(7), level: "advanced" as const, position: 2, isFeatured: true },
      { id: id(122), slug: "sample-draft-course", title: "Sample draft course", summary: "Visitors must not see this.", status: "draft" as const },
    ].map((course) => ({ status: "published" as const, publishedAt: daysAgo(30), ...course })));
    await tx.insert(courseImages).values([5, 8, 0, 9].map((n, position) => ({ courseId: id(120), mediaId: picture(n), position })));
    await tx.insert(courseInstructors).values([110, 111].map((n) => ({ courseId: id(120), instructorId: id(n) })));

    await tx.insert(testimonials).values([
      { id: id(130), name: "Sample student", quote: "A sample testimonial, long enough to show how a real one would wrap over several lines on the page.", courseId: id(120), photoId: picture(4), isVisible: true },
      { id: id(131), name: "Sample student two", quote: "A shorter sample without a photograph.", isVisible: true, position: 1 },
    ]);
    await tx.insert(statistics).values([
      { id: id(140), label: "Sample statistic", value: 1234 },
      { id: id(141), label: "Sample statistic two", value: 12, position: 1 },
      { id: id(142), label: "Sample statistic three", value: 95, suffix: "%", position: 2 },
    ]);

    const topics = ["Sample training", "Sample coffee", "Sample events"];
    await tx.insert(galleryCategories).values(topics.map((name, i) => ({ id: id(150 + i), name, slug: name.toLowerCase().replace(" ", "-"), position: i })));
    await tx.insert(galleryImages).values(mediaIds.map((mediaId, i) => ({ id: id(160 + i), mediaId, categoryId: id(150 + (i % topics.length)), caption: i % 2 ? null : `Sample caption ${i / 2 + 1}`, position: i, isFeatured: i < 5 })));

    await tx.insert(blogCategories).values([
      { id: id(200), name: "Sample technique", slug: "sample-technique" },
      { id: id(201), name: "Sample stories", slug: "sample-stories" },
    ]);
    await tx.insert(blogTags).values([
      { id: id(210), name: "Sample espresso", slug: "sample-espresso" },
      { id: id(211), name: "Sample milk", slug: "sample-milk" },
    ]);
    const post = { body: text, excerpt: "A sample introduction of one or two sentences that says what the article is about.", status: "published" as const };
    await tx.insert(blogPosts).values([
      { ...post, id: id(220), slug: "sample-featured-article", title: "Sample article chosen as the main one", categoryId: id(200), coverId: picture(0), publishedAt: daysAgo(6), isFeatured: true },
      { ...post, id: id(221), slug: "sample-article-two", title: "Sample article with a headline that runs a little longer than usual", categoryId: id(201), coverId: picture(3), publishedAt: daysAgo(3) },
      { ...post, id: id(222), slug: "sample-article-three", title: "Sample article without a picture", categoryId: id(200), publishedAt: daysAgo(12) },
      { ...post, id: id(223), slug: "sample-scheduled-article", title: "Sample article for next year", publishedAt: daysAgo(-365) },
      { ...post, id: id(224), slug: "sample-draft-article", title: "Sample draft article", status: "draft" as const, publishedAt: daysAgo(1) },
    ]);
    await tx.insert(blogPostTags).values([
      { postId: id(220), tagId: id(210) },
      { postId: id(222), tagId: id(210) },
      { postId: id(221), tagId: id(211) },
    ]);
    await tx.insert(newsCategories).values({ id: id(230), name: "Sample announcements", slug: "sample-announcements" });
    await tx.insert(newsPosts).values([
      { ...post, id: id(240), slug: "sample-news", title: "Sample announcement headline", categoryId: id(230), coverId: picture(9), publishedAt: daysAgo(2) },
      { ...post, id: id(241), slug: "sample-news-two", title: "Sample second announcement", categoryId: id(230), publishedAt: daysAgo(9) },
    ]);

    // Sunday to Friday, 10:00 to 15:00. The real opening times have to come from the school.
    await tx.insert(appointmentAvailability).values([0, 1, 2, 3, 4, 5].map((weekday) => ({ id: id(250 + weekday), weekday, startsAt: "10:00", endsAt: "15:00" })));
    await tx.insert(appointmentTypes).values({ id: id(260), name: "Sample longer appointment", description: "Shows how a choice of appointments looks.", durationMinutes: 60, position: 9 });
  });
}

export async function removeSampleContent() {
  const storage = requireStorage();
  const removed = await db.transaction(async (tx) => {
    const all = ids(1, 300);
    for (const table of [galleryImages, galleryCategories, testimonials, statistics, blogPosts, blogTags, blogCategories, newsPosts, newsCategories, courses, courseCategories, instructors, appointmentAvailability]) {
      await tx.delete(table).where(inArray(table.id, all));
    }
    // Appointments you made while trying the form keep their type, which is only switched off.
    if ((await tx.$count(appointments, eq(appointments.typeId, id(260)))) > 0) await tx.update(appointmentTypes).set({ isActive: false }).where(eq(appointmentTypes.id, id(260)));
    else await tx.delete(appointmentTypes).where(eq(appointmentTypes.id, id(260)));
    return tx.delete(mediaAssets).where(like(mediaAssets.storageKey, `media/${prefix}%`)).returning({ key: mediaAssets.storageKey });
  });
  await Promise.all(removed.map(({ key }) => storage.remove(key)));
}

async function savePictures() {
  const storage = requireStorage();
  return Promise.all(
    mediaIds.map(async (mediaId, i) => {
      const { file, alt } = pictures[i % pictures.length]!;
      const cut = cuts[Math.floor(i / pictures.length)]!;
      const image = sharp(await readFile(path.join(process.cwd(), "public", "images", `${file}.webp`)));
      if (cut === "tall") image.resize(700, 950, { fit: "cover", position: "attention" });
      if (cut === "square") image.resize(800, 800, { fit: "cover", position: "entropy" });
      const { data, info } = await image.webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
      const storageKey = `media/${mediaId}.webp`;
      await storage.write(storageKey, data, "image/webp");
      return { id: mediaId, status: "ready" as const, storageKey, originalName: `sample-${file}-${cut}.webp`, mimeType: "image/webp", sizeBytes: data.length, width: info.width, height: info.height, alt, readyAt: new Date() };
    }),
  );
}
