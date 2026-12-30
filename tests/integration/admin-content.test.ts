import { randomUUID } from "node:crypto";

import { and, asc, eq } from "drizzle-orm";
import { beforeAll, describe, expect, test, vi } from "vitest";

import type { Staff } from "@/auth/staff";
import { db } from "@/db";
import { activityLogs, blogPosts, blogPostTags, courses, galleryImages, mediaAssets, newsPosts, notifications, pageSections, statistics } from "@/db/schema";
import { addGalleryImagesAction, destroyRecordAction, moveRecordAction, removeRecordAction, restoreRecordAction, saveRecordAction } from "@/features/admin/actions/records";
import { deleteMediaAction, savePageSectionAction, saveSettingsAction } from "@/features/admin/actions/site";
import { recordKinds } from "@/features/admin/kinds";
import type { ActionResult } from "@/features/admin/result";
import { findMediaUse } from "@/server/admin/media";
import { getEditablePage } from "@/server/admin/site";
import { getArticle, listArticles } from "@/server/content/articles";
import { getCourse } from "@/server/content/courses";
import { getPageContent } from "@/server/content/pages";
import { getSettings } from "@/server/settings";
import { requireStorage } from "@/server/storage";
import { signInAs } from "../support/act";
import { createStaff } from "../support/staff";

const background: Promise<unknown>[] = [];
const refreshed = vi.hoisted(() => vi.fn());
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: refreshed }));
vi.mock("next/server", () => ({ after: (task: () => Promise<unknown>) => void background.push(task()) }));

let owner: Staff, admin: Staff, editor: Staff;
beforeAll(async () => {
  [owner, admin, editor] = await Promise.all([createStaff("super_admin"), createStaff("admin"), createStaff("editor")]);
});

const saved = <T>(result: ActionResult<T>) => (result.ok ? result.data : expect.fail(`expected success, got: ${result.message} ${JSON.stringify(result.errors)}`));
const refused = <T>(result: ActionResult<T>) => (result.ok ? expect.fail("expected a refusal") : result);

const seo = { seoTitle: "", seoDescription: "" };
const course = { title: "Test course", slug: "", summary: "For tests.", description: "", categoryId: null, coverId: null, duration: "", level: null, schedule: "", curriculum: [], outcomes: [], requirements: [], imageIds: [], instructorIds: [], status: "draft", isFeatured: false, ...seo };
const article = { title: "Test article", slug: "", excerpt: "", body: "<p>Hello</p>", coverId: null, categoryId: null, authorId: null, status: "draft", publishedAt: "", isFeatured: false, ...seo };
const post = { ...article, tagIds: [] };

async function addImage() {
  const id = randomUUID();
  const storageKey = `media/${id}.webp`;
  await db.insert(mediaAssets).values({ id, status: "ready", storageKey, originalName: "test.png", mimeType: "image/webp", sizeBytes: 10, width: 10, height: 10, uploadedBy: owner.id });
  return { id, url: requireStorage().publicUrl(storageKey) };
}

describe("who may change what", () => {
  test("follows the role for every kind of record", async () => {
    signInAs(editor);
    const outcomes = await Promise.all(Object.keys(recordKinds).map(async (kind) => [kind, (await saveRecordAction(kind, null, {})).ok === false && refusedMessage(await saveRecordAction(kind, null, {}))] as const));
    const mayTry = outcomes.filter(([, message]) => message === "Please check the highlighted fields.").map(([kind]) => kind);
    expect(mayTry.sort()).toEqual(["blogCategory", "blogPost", "blogTag", "galleryCategory", "galleryImage", "newsCategory", "newsPost"]);
  });
  const refusedMessage = (result: ActionResult<unknown>) => refused(result).message;

  test("nobody gets in without signing in, or with made-up input", async () => {
    signInAs(null);
    expect((await saveRecordAction("blogPost", null, post)).ok).toBe(false);
    signInAs(owner);
    for (const kind of ["users", "constructor", null, {}]) expect((await saveRecordAction(kind, null, post)).ok).toBe(false);
    expect(refused(await saveRecordAction("blogPost", "1 or 1=1", post)).message).toMatch("no longer exists");
    expect(refused(await saveRecordAction("blogPost", randomUUID(), post)).message).toMatch("no longer exists");
  });

  test("each group of settings asks for its own permission", async () => {
    signInAs(editor);
    expect(refused(await saveSettingsAction("contact", {})).message).toMatch(/role/i);
    signInAs(admin);
    expect(refused(await saveSettingsAction("email", { notifyAddress: "x@example.com" })).message).toMatch(/role/i);
    signInAs(owner);
    saved(await saveSettingsAction("email", { notifyAddress: "desk@example.com" }));
    expect((await getSettings("email")).notifyAddress).toBe("desk@example.com");
  });
});

describe("addresses", () => {
  test("are made from the title and never clash", async () => {
    signInAs(owner);
    const first = saved(await saveRecordAction("blogPost", null, { ...post, title: "Café & Crème: 101" }));
    const second = saved(await saveRecordAction("blogPost", null, { ...post, title: "Café & Crème: 101" }));
    expect([first.slug, second.slug]).toEqual(["cafe-and-creme-101", "cafe-and-creme-101-2"]);
    expect(saved(await saveRecordAction("blogPost", null, { ...post, title: "कफी" })).slug).toBe("blog-post");
    expect(refused(await saveRecordAction("blogPost", second.id, { ...post, slug: "cafe-and-creme-101" })).errors.slug).toMatch("Another");
    expect(refused(await saveRecordAction("blogPost", second.id, { ...post, slug: "../admin" })).errors.slug).toBeTruthy();
    // Changing the title later must not break links people have already shared.
    expect(saved(await saveRecordAction("blogPost", first.id, { ...post, title: "New title" })).slug).toBe("cafe-and-creme-101");
  });
});

describe("articles", () => {
  test("stay private until published, and a future date waits", async () => {
    signInAs(editor);
    const { id, slug } = saved(await saveRecordAction("newsPost", null, { ...article, title: "Quiet draft" }));
    expect(await getArticle("news", slug!)).toBeNull();
    const later = saved(await saveRecordAction("newsPost", id, { ...article, title: "Quiet draft", status: "published", publishedAt: "2090-01-01T09:00" }));
    expect(later.wentLive).toBe(false);
    expect(await getArticle("news", slug!)).toBeNull();
    const [row] = await db.select().from(newsPosts).where(eq(newsPosts.id, id));
    expect(row!.publishedAt!.toISOString()).toBe("2090-01-01T03:15:00.000Z"); // 9:00 in Nepal
    const live = saved(await saveRecordAction("newsPost", id, { ...article, title: "Quiet draft", status: "published", publishedAt: "" }));
    expect(live.wentLive).toBe(false); // the far date is kept when the box is empty
    expect(saved(await saveRecordAction("newsPost", id, { ...article, title: "Quiet draft", status: "published", publishedAt: "2026-01-01T09:00" })).wentLive).toBe(true);
    expect(await getArticle("news", slug!)).toMatchObject({ title: "Quiet draft" });
    expect(refreshed).toHaveBeenCalledWith("/", "layout");
  });

  test("publishing tells colleagues, but not the person who did it", async () => {
    signInAs(editor);
    const { id } = saved(await saveRecordAction("blogPost", null, { ...post, title: "Big news", status: "published" }));
    await Promise.all(background);
    const told = await db.select({ userId: notifications.userId }).from(notifications).where(eq(notifications.href, `/admin/blog/${id}`));
    expect(told.map(({ userId }) => userId).sort()).toEqual([owner.id, admin.id].sort());
  });

  test("lose scripts, foreign images and hidden handlers", async () => {
    signInAs(editor);
    const { id } = saved(await saveRecordAction("blogPost", null, { ...post, body: `<p onclick="x()">Hi</p><script>x()</script><img src="https://tracker.example/a.png"><a href="javascript:x()">go</a>` }));
    const [row] = await db.select().from(blogPosts).where(eq(blogPosts.id, id));
    expect(row!.body).not.toMatch(/script|onclick|tracker/);
    expect(row!.body).toContain("Hi");
  });

  test("keep their tags, and unknown choices are refused without saving anything", async () => {
    signInAs(editor);
    const tag = saved(await saveRecordAction("blogTag", null, { name: "Espresso", slug: "" }));
    const { id } = saved(await saveRecordAction("blogPost", null, { ...post, tagIds: [tag.id, tag.id] }));
    expect(await db.$count(blogPostTags, eq(blogPostTags.postId, id))).toBe(1);
    expect(refused(await saveRecordAction("blogPost", id, { ...post, title: "Changed", tagIds: [randomUUID()] })).message).toMatch("deleted in the meantime");
    const [row] = await db.select().from(blogPosts).where(eq(blogPosts.id, id));
    expect(row!.title).toBe("Test article");
    expect(await db.$count(blogPostTags, eq(blogPostTags.postId, id))).toBe(1);
  });
});

describe("the trash", () => {
  test("takes a course off the site, gives it back as a draft, and only then deletes it", async () => {
    signInAs(admin);
    const { id, slug } = saved(await saveRecordAction("course", null, { ...course, status: "published", outcomes: ["Pull a shot"], curriculum: [{ title: "Day one", topics: ["Grind"] }] }));
    expect(await getCourse(slug!)).toMatchObject({ outcomes: ["Pull a shot"] });
    expect(refused(await destroyRecordAction("course", id)).message).toMatch("trash first");
    saved(await removeRecordAction("course", id));
    expect(await getCourse(slug!)).toBeNull();
    expect(refused(await saveRecordAction("course", id, course)).message).toMatch("in the trash");
    saved(await restoreRecordAction("course", id));
    const [row] = await db.select().from(courses).where(eq(courses.id, id));
    expect(row).toMatchObject({ status: "draft", deletedAt: null });
    saved(await removeRecordAction("course", id));
    saved(await destroyRecordAction("course", id));
    expect(await db.$count(courses, eq(courses.id, id))).toBe(0);
    const log = await db.select({ action: activityLogs.action }).from(activityLogs).where(and(eq(activityLogs.entityId, id), eq(activityLogs.actorId, admin.id))).orderBy(asc(activityLogs.id));
    expect(log.map(({ action }) => action)).toEqual(["course.published", "course.trashed", "course.restored", "course.trashed", "course.deleted"]);
  });
});

describe("order", () => {
  test("moves one step at a time and survives several people at once", async () => {
    signInAs(admin);
    const ids: string[] = [];
    for (const label of ["A", "B", "C", "D"]) ids.push(saved(await saveRecordAction("statistic", null, { label, value: 1, suffix: "", isVisible: true })).id);
    const order = async () => (await db.select().from(statistics).orderBy(asc(statistics.position))).map(({ label }) => label).join("");
    saved(await moveRecordAction("statistic", ids[3], "first"));
    expect(await order()).toBe("DABC");
    saved(await moveRecordAction("statistic", ids[0], "down"));
    expect(await order()).toBe("DBAC");
    saved(await moveRecordAction("statistic", ids[3], "up")); // already first
    await Promise.all(ids.map((id) => moveRecordAction("statistic", id, "up")));
    const positions = (await db.select({ position: statistics.position }).from(statistics)).map(({ position }) => position).sort();
    expect(positions).toEqual([0, 1, 2, 3]);
    expect((await moveRecordAction("statistic", ids[0], "sideways")).ok).toBe(false);
  });
});

describe("images", () => {
  test("in use cannot be deleted, and the places are named", async () => {
    signInAs(owner);
    const image = await addImage();
    const { id } = saved(await saveRecordAction("blogPost", null, { ...post, title: "With a picture", coverId: image.id }));
    expect(await findMediaUse(image.id)).toEqual([expect.objectContaining({ title: "With a picture" })]);
    expect((await deleteMediaAction(image.id)).ok).toBe(false);
    saved(await saveRecordAction("blogPost", id, { ...post, title: "With a picture", body: `<p>See</p><img src="${image.url}" alt="">` }));
    expect((await deleteMediaAction(image.id)).ok).toBe(false);
    saved(await saveRecordAction("blogPost", id, post));
    saved(await deleteMediaAction(image.id));
    expect(await db.$count(mediaAssets, eq(mediaAssets.id, image.id))).toBe(0);
  });

  test("join the gallery once", async () => {
    signInAs(editor);
    const image = await addImage();
    expect(saved(await addGalleryImagesAction({ mediaIds: [image.id], categoryId: null }))).toBe(1);
    expect(refused(await addGalleryImagesAction({ mediaIds: [image.id], categoryId: null })).message).toMatch("already");
    expect(await db.$count(galleryImages, eq(galleryImages.mediaId, image.id))).toBe(1);
  });
});

describe("pages and settings", () => {
  test("save one section, show it, and hide it again", async () => {
    signInAs(admin);
    const intro = { title: "A new title", intro: "Short." };
    saved(await savePageSectionAction("about", "intro", { ...intro, isVisible: true }));
    expect((await getPageContent("about")).intro).toMatchObject(intro);
    saved(await savePageSectionAction("about", "intro", { ...intro, isVisible: false }));
    expect((await getPageContent("about")).intro).toBeNull();
    expect((await getEditablePage("about")).find(({ section }) => section === "intro")).toMatchObject({ content: intro, isVisible: false, editor: admin.name });
    await db.delete(pageSections).where(and(eq(pageSections.page, "about"), eq(pageSections.section, "intro")));
  });

  test("refuse unknown sections and roles without access", async () => {
    signInAs(admin);
    for (const [page, section] of [["about", "nope"], ["nope", "intro"], ["about", "constructor"], ["__proto__", "x"]]) expect((await savePageSectionAction(page, section, { isVisible: true })).ok).toBe(false);
    signInAs(editor);
    expect((await savePageSectionAction("about", "intro", { title: "x", intro: "y", isVisible: true })).ok).toBe(false);
  });

  test("clean legal text and refuse images from elsewhere", async () => {
    signInAs(owner);
    const terms = (await getEditablePage("terms"))[0]!;
    saved(await savePageSectionAction("terms", terms.section, { ...terms.content, body: "<h2>One</h2><script>x()</script>", isVisible: true }));
    const [row] = await db.select().from(pageSections).where(eq(pageSections.page, "terms"));
    expect((row!.content as { body: string }).body).toBe("<h2>One</h2>");
    const general = await getSettings("general");
    const logo = { src: "https://elsewhere.example/logo.png", alt: "", width: 10, height: 10 };
    expect(refused(await saveSettingsAction("general", { ...general, logo })).errors.logo).toMatch("library");
    const links = [{ label: "Bad", href: "javascript:alert(1)" }];
    expect((await saveSettingsAction("footer", { text: null, links, copyright: null })).ok).toBe(false);
  });
});

test("the public lists only show what is live", async () => {
  const now = new Date();
  const rows = await db.select().from(blogPosts);
  const live = rows.filter(({ status, publishedAt, deletedAt }) => status === "published" && publishedAt && publishedAt <= now && !deletedAt);
  expect((await listArticles("blog")).length).toBe(live.length);
});
