import type { LibraryImage } from "@/server/admin/media";

/** The same rules as the server, checked first so that people do not wait for an upload that will be refused. */
export const acceptedImages = "image/jpeg,image/png,image/webp,image/avif";
const maxBytes = 10 * 1024 * 1024;

async function call<T>(url: string, method: "GET" | "POST", body?: unknown): Promise<T> {
  const response = await fetch(url, { method, ...(body !== undefined && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }) }).catch(() => {
    throw new Error("The site could not be reached. Check your connection.");
  });
  const reply = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!response.ok || !reply) throw new Error(reply?.error ?? "Something went wrong. Please try again.");
  return reply;
}

/** Sends one file to storage and answers with the finished image. Throws an Error with a message for the person. */
export async function uploadImage(file: File): Promise<LibraryImage> {
  if (!acceptedImages.split(",").includes(file.type)) throw new Error(`${file.name}: use a JPEG, PNG, WebP or AVIF image.`);
  if (file.size > maxBytes) throw new Error(`${file.name}: images can be up to 10 MB.`);
  const { id, upload } = await call<{ id: string; upload: { url: string; method: string; headers: Record<string, string> } }>("/api/admin/media", "POST", {
    fileName: file.name.slice(-200),
    contentType: file.type,
    sizeBytes: file.size,
  });
  const sent = await fetch(upload.url, { method: upload.method, headers: upload.headers, body: file }).catch(() => null);
  if (!sent?.ok) throw new Error(`${file.name}: the upload did not finish. Please try again.`);
  const image = await call<{ url: string; alt: string; width: number; height: number }>(`/api/admin/media/${id}`, "POST");
  return { id, src: image.url, alt: image.alt, width: image.width, height: image.height, name: file.name, sizeBytes: file.size, createdAt: new Date().toISOString() };
}

export const searchLibrary = (q: string, page: number) => call<{ images: LibraryImage[]; total: number }>(`/api/admin/media?${new URLSearchParams({ q, page: String(page) })}`, "GET");
