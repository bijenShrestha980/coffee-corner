import "server-only";

export type UploadTarget = { url: string; method: "PUT"; headers: Record<string, string> };

/** To change storage service, write another implementation of this and return it from ./index.ts. */
export interface StorageProvider {
  readonly name: string;
  /** An address the browser may use once, for a few minutes, to upload exactly this file. */
  createUpload(file: { key: string; contentType: string; sizeBytes: number }): Promise<UploadTarget>;
  /** Null when the object does not exist. Throws when it is larger than maxBytes. */
  read(key: string, maxBytes: number): Promise<Buffer | null>;
  write(key: string, data: Buffer, contentType: string): Promise<void>;
  remove(key: string): Promise<void>;
  publicUrl(key: string): string;
}

export const uploadLifetimeSeconds = 300;

/** Names come from random ids, so a stored file never changes and browsers may keep it for a year. */
export const cacheForever = "public, max-age=31536000, immutable";
