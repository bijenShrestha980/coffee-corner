import "server-only";

import { env } from "@/env";
import { AppError } from "@/server/errors";
import { localStorageProvider } from "./local";
import type { StorageProvider } from "./provider";
import { r2Provider } from "./r2";

const hasR2 = Boolean(env.R2_ENDPOINT && env.R2_BUCKET && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY && env.MEDIA_URL);

/** Null on the live site, and in development once R2 is configured. */
export const localStorage = env.LOCAL_SERVICES && !hasR2 ? localStorageProvider({ directory: env.LOCAL_DATA_DIR, secret: env.BETTER_AUTH_SECRET }) : null;

export const storageProvider: StorageProvider | null = hasR2
  ? r2Provider({
      endpoint: env.R2_ENDPOINT!,
      bucket: env.R2_BUCKET!,
      accessKeyId: env.R2_ACCESS_KEY_ID!,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY!,
      publicUrl: env.MEDIA_URL!,
    })
  : localStorage;

export function requireStorage(): StorageProvider {
  if (!storageProvider) throw new AppError("unavailable", "Image storage is not set up yet.");
  return storageProvider;
}
