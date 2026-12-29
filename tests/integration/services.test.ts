import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { eq } from "drizzle-orm";
import sharp from "sharp";
import { afterEach, describe, expect, test, vi } from "vitest";

import { db } from "@/db";
import { emailMessages, mediaAssets, notifications } from "@/db/schema";
import { passwordResetEmail } from "@/emails/account";
import { env } from "@/env";
import { sendEmail } from "@/server/email";
import { resendProvider } from "@/server/email/resend";
import { deleteMedia, finishUpload, startUpload, uploadRequest } from "@/server/media";
import { notifyStaff } from "@/server/notifications";
import { oneSignalProvider } from "@/server/push";
import { localStorage as storage } from "@/server/storage";
import { r2Provider } from "@/server/storage/r2";
import { createStaff } from "../support/staff";

const brand = { siteName: "Coffee Corner", siteUrl: "https://example.com", address: "Chabahil" };
const content = passwordResetEmail(brand, { name: `<img src=x onerror="alert(1)">`, url: "https://example.com/reset" });

afterEach(() => vi.unstubAllGlobals());

describe("email", () => {
  test("escapes names and links in every template", () => {
    expect(content.html).not.toContain("<img src=x");
    expect(content.html).toContain("&lt;img src=x");
  });

  test("records a failure instead of throwing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { ok, id } = await sendEmail({ to: "a@example.com", template: "test", content }, { name: "broken", send: () => Promise.reject(new Error("service down")) });
    expect(ok).toBe(false);
    const [row] = await db.select().from(emailMessages).where(eq(emailMessages.id, id));
    expect(row).toMatchObject({ status: "failed", error: "service down", recipient: "a@example.com" });
  });

  test("talks to Resend in its format, with a key that prevents duplicates, and retries once", async () => {
    const calls = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response("{}", { status: 503 })).mockResolvedValueOnce(Response.json({ id: "resend-1" }));
    vi.stubGlobal("fetch", calls);
    const provider = resendProvider({ apiKey: "key", from: "Coffee Corner <hello@example.com>" });
    await expect(provider.send({ id: "one", to: "a@example.com", ...content })).resolves.toEqual({ messageId: "resend-1" });
    expect(calls).toHaveBeenCalledTimes(2);
    const [url, init] = calls.mock.calls[1]!;
    expect(url).toBe("https://api.resend.com/emails");
    expect(init?.headers).toMatchObject({ Authorization: "Bearer key", "Idempotency-Key": "one" });
    expect(JSON.parse(String(init?.body))).toMatchObject({ from: "Coffee Corner <hello@example.com>", to: ["a@example.com"] });
  });
});

describe("staff notices", () => {
  test("reach only people with the permission, and push carries no personal details", async () => {
    const [admin, editor] = await Promise.all([createStaff("admin"), createStaff("editor")]);
    await notifyStaff({
      permission: "inquiries.manage",
      kind: "inquiry",
      title: "New enquiry from Maya",
      href: "/admin/inquiries",
      push: { title: "New enquiry", body: "Open the admin to read it." },
    });
    const rows = await db.select().from(notifications);
    expect(rows.map((row) => row.userId)).toContain(admin.id);
    expect(rows.map((row) => row.userId)).not.toContain(editor.id);
    const folder = path.join(env.LOCAL_DATA_DIR, "push");
    const [file] = await readdir(folder);
    expect(await readFile(path.join(folder, file!), "utf8")).not.toContain("Maya");
  });

  test("OneSignal receives the staff ids and an absolute link", async () => {
    const calls = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ id: "1" }));
    vi.stubGlobal("fetch", calls);
    await oneSignalProvider({ appId: "app", apiKey: "key", siteUrl: "https://example.com" }).send({ id: "1", userIds: ["u1"], title: "T", body: "B", path: "/admin" });
    expect(JSON.parse(String(calls.mock.calls[0]![1]?.body))).toMatchObject({ app_id: "app", include_aliases: { external_id: ["u1"] }, url: "https://example.com/admin" });
  });
});

describe("images", () => {
  const picture = () => sharp({ create: { width: 3000, height: 1500, channels: 3, background: "#845228" } });

  async function upload(data: Buffer, staffId: string, contentType: "image/jpeg" | "image/png" | "image/avif" = "image/jpeg") {
    const { id } = await startUpload(uploadRequest.parse({ fileName: "photo.jpg", contentType, sizeBytes: data.length }), staffId);
    await storage!.write(`pending/${id}`, data, contentType);
    return id;
  }

  test("are resized, converted to WebP and stripped of GPS data", async () => {
    const editor = await createStaff("editor");
    const original = await picture().withExif({ IFD3: { GPSLatitudeRef: "N", GPSLatitude: "27/1 43/1 0/1" } }).jpeg().toBuffer();
    expect((await sharp(original).metadata()).exif).toBeDefined();

    const id = await upload(original, editor.id);
    const image = await finishUpload(id, editor.id);
    expect(image).toMatchObject({ width: 2560, height: 1280, url: `/api/local-storage/media/${id}.webp` });
    const saved = await sharp(await storage!.read(`media/${id}.webp`, 1e7) as Buffer).metadata();
    expect(saved.format).toBe("webp");
    expect(saved.exif).toBeUndefined();
    expect(await storage!.read(`pending/${id}`, 1e7)).toBeNull();

    await deleteMedia(id, editor.id);
    expect(await storage!.read(`media/${id}.webp`, 1e7)).toBeNull();
  });

  test("AVIF works, and finishing twice at once saves it once", async () => {
    const editor = await createStaff("editor");
    const id = await upload(await picture().resize(64).avif().toBuffer(), editor.id, "image/avif");
    const [a, b] = await Promise.all([finishUpload(id, editor.id), finishUpload(id, editor.id)]);
    expect(a).toEqual(b);
  });

  test.each([
    ["a web page", Buffer.from("<html><script>alert(1)</script></html>")],
    ["an SVG with a script", Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><script>alert(1)</script></svg>`)],
    ["a cut-off JPEG", Buffer.from("ffd8ffe000104a46494600", "hex")],
  ])("%s named .jpg is refused and removed", async (_name, data) => {
    const editor = await createStaff("editor");
    const id = await upload(data, editor.id);
    await expect(finishUpload(id, editor.id)).rejects.toMatchObject({ code: "invalid" });
    expect(await db.select().from(mediaAssets).where(eq(mediaAssets.id, id))).toEqual([]);
    expect(await storage!.read(`pending/${id}`, 1e7)).toBeNull();
  });

  test("another person cannot finish my upload, and types and sizes are limited", async () => {
    const [mine, theirs] = await Promise.all([createStaff("editor"), createStaff("editor")]);
    const id = await upload(await picture().jpeg().toBuffer(), mine.id);
    await expect(finishUpload(id, theirs.id)).rejects.toMatchObject({ code: "not_found" });
    const file = { fileName: "a.svg", contentType: "image/svg+xml", sizeBytes: 10 };
    expect(uploadRequest.safeParse(file).success).toBe(false);
    expect(uploadRequest.safeParse({ ...file, contentType: "image/png", sizeBytes: 11 * 1024 * 1024 }).success).toBe(false);
  });

  test("upload addresses only accept the agreed file", async () => {
    const key = `pending/${randomUUID()}`;
    const { url } = await storage!.createUpload({ key, contentType: "image/png", sizeBytes: 100 });
    const query = new URL(url, "http://localhost").searchParams;
    const accepts = (k: string, type: string, size: number) => storage!.acceptsUpload(k, type, size, Number(query.get("expires")), query.get("signature")!);
    expect(accepts(key, "image/png", 100)).toBe(true);
    expect(accepts(key, "image/png", 101)).toBe(false);
    expect(accepts(key, "text/html", 100)).toBe(false);
    expect(accepts(`pending/${randomUUID()}`, "image/png", 100)).toBe(false);
    await expect(storage!.read("media/../../.env.local", 1e6)).rejects.toThrow();
  });

  test("R2 addresses sign the type and size, expire, and never contain the secret", async () => {
    const r2 = r2Provider({ endpoint: "https://id.r2.cloudflarestorage.com", bucket: "media", accessKeyId: "access", secretAccessKey: "very-secret", publicUrl: "https://media.example.com" });
    const { url } = await r2.createUpload({ key: "pending/1", contentType: "image/png", sizeBytes: 100 });
    const query = new URL(url).searchParams;
    expect(query.get("X-Amz-SignedHeaders")).toBe("content-length;content-type;host");
    expect(query.get("X-Amz-Expires")).toBe("300");
    expect(url).not.toContain("very-secret");
  });
});
