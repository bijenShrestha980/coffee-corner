import "server-only";

import { randomUUID } from "node:crypto";

import { and, eq, lt, sql } from "drizzle-orm";
import sharp from "sharp";
import { z } from "zod";

import { db } from "@/db";
import { mediaAssets } from "@/db/schema";
import { logActivity } from "./activity";
import { findMediaUse } from "./admin/media";
import { AppError } from "./errors";
import { requireStorage } from "./storage";

/* SVG is left out on purpose: an SVG file can carry scripts. */
export const imageTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;
export const maxImageBytes = 10 * 1024 * 1024;
const maxPixels = 50_000_000;
const longestEdge = 2560;

export const uploadRequest = z.object({
  fileName: z.string().trim().min(1).max(200),
  contentType: z.enum(imageTypes, "Use a JPEG, PNG, WebP or AVIF image."),
  sizeBytes: z.number().int().positive().max(maxImageBytes, "Images can be up to 10 MB."),
  alt: z.string().trim().max(300).default(""),
});

/** Step 1: reserve a place and give the browser an address to upload to. */
export async function startUpload(input: z.output<typeof uploadRequest>, staffId: string) {
  const storage = requireStorage();
  await removeAbandonedUploads();
  const id = randomUUID();
  const storageKey = `pending/${id}`;
  await db.insert(mediaAssets).values({
    id,
    storageKey,
    originalName: input.fileName,
    mimeType: input.contentType,
    sizeBytes: input.sizeBytes,
    alt: input.alt,
    uploadedBy: staffId,
  });
  const upload = await storage.createUpload({ key: storageKey, contentType: input.contentType, sizeBytes: input.sizeBytes });
  return { id, upload };
}

/**
 * Step 2: open the uploaded file and check that it really is an image, whatever its name claims. It is then
 * saved again as WebP, which removes hidden data such as the GPS position a phone adds to photographs.
 */
export async function finishUpload(id: string, staffId: string) {
  const storage = requireStorage();
  const [asset] = await db.select().from(mediaAssets).where(eq(mediaAssets.id, id));
  if (!asset || asset.uploadedBy !== staffId) throw new AppError("not_found", "That upload no longer exists.");
  if (asset.status === "ready") return describe(asset);

  const original = await storage.read(asset.storageKey, maxImageBytes);
  if (!original) throw new AppError("conflict", "The file has not arrived yet. Please upload it again.");

  const image = await convert(original);
  if (!image) {
    await storage.remove(asset.storageKey);
    await db.delete(mediaAssets).where(eq(mediaAssets.id, id));
    throw new AppError("invalid", "This file is not a readable JPEG, PNG, WebP or AVIF image.");
  }

  const finalKey = `media/${id}.webp`;
  await storage.write(finalKey, image.data, "image/webp");
  const saved = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(mediaAssets)
      .set({ status: "ready", storageKey: finalKey, mimeType: "image/webp", sizeBytes: image.data.length, width: image.width, height: image.height, readyAt: new Date() })
      .where(and(eq(mediaAssets.id, id), eq(mediaAssets.status, "pending")))
      .returning();
    if (row) await logActivity({ actorId: staffId, action: "media.uploaded", entity: { type: "media", id }, details: { name: asset.originalName } }, tx);
    return row;
  });
  await storage.remove(asset.storageKey).catch((error: unknown) => console.error("A finished upload was not tidied away:", error));
  // Two simultaneous requests for the same upload: the first one saved it.
  if (!saved) return finishUpload(id, staffId);
  return describe(saved);
}

/** Refuses while the image is in use, because a page would be left with a gap. */
export async function deleteMedia(id: string, staffId: string) {
  const storage = requireStorage();
  const uses = await findMediaUse(id);
  if (uses.length > 0) throw new AppError("conflict", `This image is in use: ${uses.slice(0, 5).map(({ where, title }) => `${where} (${title})`).join(", ")}. Replace it there first.`);
  const removed = await db.transaction(async (tx) => {
    const [row] = await tx.delete(mediaAssets).where(eq(mediaAssets.id, id)).returning();
    if (row) await logActivity({ actorId: staffId, action: "media.deleted", entity: { type: "media", id }, details: { name: row.originalName } }, tx);
    return row;
  });
  if (!removed) throw new AppError("not_found", "That image no longer exists.");
  await storage.remove(removed.storageKey);
}

async function convert(data: Buffer) {
  try {
    const source = sharp(data, { limitInputPixels: maxPixels, failOn: "error" });
    const { format, compression } = await source.metadata();
    const accepted = format === "jpeg" || format === "png" || format === "webp" || (format === "heif" && compression === "av1");
    if (!accepted) return null;
    const { data: output, info } = await source
      .rotate() // applies the camera's orientation before that note is removed
      .resize({ width: longestEdge, height: longestEdge, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 86 })
      .toBuffer({ resolveWithObject: true });
    return { data: output, width: info.width, height: info.height };
  } catch {
    return null;
  }
}

async function removeAbandonedUploads() {
  const storage = requireStorage();
  const stale = await db
    .delete(mediaAssets)
    .where(and(eq(mediaAssets.status, "pending"), lt(mediaAssets.createdAt, sql`now() - interval '1 day'`)))
    .returning({ key: mediaAssets.storageKey });
  await Promise.allSettled(stale.map(({ key }) => storage.remove(key)));
}

function describe(asset: typeof mediaAssets.$inferSelect) {
  return { id: asset.id, url: requireStorage().publicUrl(asset.storageKey), alt: asset.alt, width: asset.width!, height: asset.height! };
}
