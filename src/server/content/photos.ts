import "server-only";

import type { Photo } from "@/features/home/types";
import { mediaAssets } from "@/db/schema";
import { storageProvider } from "@/server/storage";

/** The columns every query needs to show a picture. */
export const photoColumns = { key: mediaAssets.storageKey, alt: mediaAssets.alt, width: mediaAssets.width, height: mediaAssets.height, status: mediaAssets.status };

type PhotoRow = { key: string; alt: string; width: number | null; height: number | null; status: "pending" | "ready" } | null;

export function toPhoto(row: PhotoRow): (Photo & { width: number; height: number }) | null {
  if (!row || row.status !== "ready" || !row.width || !row.height || !storageProvider) return null;
  return { src: storageProvider.publicUrl(row.key), alt: row.alt, width: row.width, height: row.height };
}
