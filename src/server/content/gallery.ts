import "server-only";

import { asc, desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { galleryCategories, galleryImages, mediaAssets } from "@/db/schema";
import { photoColumns, toPhoto } from "./photos";

export async function listGallery(options: { featuredFirst?: boolean; limit?: number } = {}) {
  const rows = await db
    .select({ id: galleryImages.id, caption: galleryImages.caption, category: { name: galleryCategories.name, slug: galleryCategories.slug }, photo: photoColumns })
    .from(galleryImages)
    .innerJoin(mediaAssets, eq(mediaAssets.id, galleryImages.mediaId))
    .leftJoin(galleryCategories, eq(galleryCategories.id, galleryImages.categoryId))
    .orderBy(...(options.featuredFirst ? [desc(galleryImages.isFeatured)] : []), asc(galleryImages.position), desc(galleryImages.createdAt))
    .limit(options.limit ?? 300);
  return rows.flatMap(({ photo, ...row }) => {
    const picture = toPhoto(photo);
    return picture ? [{ ...row, ...picture }] : [];
  });
}
export type GalleryItem = Awaited<ReturnType<typeof listGallery>>[number];
