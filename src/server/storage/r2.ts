import "server-only";

import { AwsClient } from "aws4fetch";

import { cacheForever, type StorageProvider, uploadLifetimeSeconds } from "./provider";

type R2Options = { endpoint: string; bucket: string; accessKeyId: string; secretAccessKey: string; publicUrl: string };

export function r2Provider(options: R2Options): StorageProvider {
  const client = new AwsClient({ accessKeyId: options.accessKeyId, secretAccessKey: options.secretAccessKey, service: "s3", region: "auto" });
  const address = (key: string) => `${options.endpoint.replace(/\/+$/, "")}/${options.bucket}/${key}`;
  const request = (key: string, init: RequestInit) => client.fetch(address(key), { ...init, signal: AbortSignal.timeout(20_000) });
  const fail = (action: string, response: Response) => new Error(`R2 could not ${action}: ${response.status}`);

  return {
    name: "r2",
    async createUpload({ key, contentType, sizeBytes }) {
      const url = new URL(address(key));
      url.searchParams.set("X-Amz-Expires", String(uploadLifetimeSeconds));
      // Signing the type and length makes R2 refuse any other kind or size of file.
      const signed = await client.sign(url, {
        method: "PUT",
        headers: { "Content-Type": contentType, "Content-Length": String(sizeBytes) },
        aws: { signQuery: true, allHeaders: true },
      });
      return { url: signed.url, method: "PUT", headers: { "Content-Type": contentType } };
    },
    async read(key, maxBytes) {
      const response = await request(key, { method: "GET" });
      if (response.status === 404) return null;
      if (!response.ok) throw fail("read a file", response);
      if (Number(response.headers.get("content-length") ?? 0) > maxBytes) {
        await response.body?.cancel();
        throw new Error("The stored file is larger than allowed");
      }
      return Buffer.from(await response.arrayBuffer());
    },
    async write(key, data, contentType) {
      const response = await request(key, {
        method: "PUT",
        body: new Uint8Array(data),
        headers: { "Content-Type": contentType, "Cache-Control": cacheForever },
      });
      if (!response.ok) throw fail("save a file", response);
    },
    async remove(key) {
      const response = await request(key, { method: "DELETE" });
      if (!response.ok && response.status !== 404) throw fail("delete a file", response);
    },
    publicUrl: (key) => `${options.publicUrl}/${key}`,
  };
}
