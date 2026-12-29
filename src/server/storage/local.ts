import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

import { type StorageProvider, uploadLifetimeSeconds } from "./provider";

const keyPattern = /^(pending|media)\/[0-9a-f-]{36}(\.webp)?$/;

/** For development: files go into a folder, served by src/app/api/local-storage. Signed the way R2 signs uploads. */
export function localStorageProvider(options: { directory: string; secret: string }) {
  const locate = (key: string) => {
    if (!keyPattern.test(key)) throw new Error("Unexpected storage key");
    return path.join(/*turbopackIgnore: true*/ options.directory, "storage", key);
  };
  const sign = (key: string, contentType: string, sizeBytes: number, expires: number) =>
    createHmac("sha256", options.secret).update(["upload", key, contentType, sizeBytes, expires].join("\n")).digest("hex");

  const provider: StorageProvider = {
    name: "local",
    async createUpload({ key, contentType, sizeBytes }) {
      const expires = Math.floor(Date.now() / 1000) + uploadLifetimeSeconds;
      const query = new URLSearchParams({ expires: String(expires), signature: sign(key, contentType, sizeBytes, expires) });
      return { url: `/api/local-storage/${key}?${query}`, method: "PUT", headers: { "Content-Type": contentType } };
    },
    async read(key, maxBytes) {
      const file = locate(key);
      const info = await stat(file).catch(() => null);
      if (!info) return null;
      if (info.size > maxBytes) throw new Error("The stored file is larger than allowed");
      return readFile(file);
    },
    async write(key, data) {
      const file = locate(key);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, data);
    },
    async remove(key) {
      await rm(locate(key), { force: true });
    },
    publicUrl: (key) => `/api/local-storage/${key}`,
  };

  return {
    ...provider,
    isKey: (key: string) => keyPattern.test(key),
    /** Whether this upload is the one createUpload allowed. */
    acceptsUpload(key: string, contentType: string, sizeBytes: number, expires: number, signature: string) {
      const expected = Buffer.from(sign(key, contentType, sizeBytes, expires));
      const given = Buffer.from(signature);
      return expires * 1000 > Date.now() && expected.length === given.length && timingSafeEqual(expected, given);
    },
  };
}
