import { maxImageBytes } from "@/server/media";
import { localStorage } from "@/server/storage";

/** Stands in for Cloudflare R2 during development. It does not exist on the live site. */

type Context = { params: Promise<{ key: string[] }> };

export async function GET(_request: Request, { params }: Context) {
  const key = (await params).key.join("/");
  if (!localStorage?.isKey(key) || !key.startsWith("media/")) return new Response(null, { status: 404 });
  const data = await localStorage.read(key, maxImageBytes);
  if (!data) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(data), { headers: { "Content-Type": "image/webp", "X-Content-Type-Options": "nosniff" } });
}

export async function PUT(request: Request, { params }: Context) {
  const key = (await params).key.join("/");
  if (!localStorage?.isKey(key)) return new Response(null, { status: 404 });

  const query = new URL(request.url).searchParams;
  const contentType = request.headers.get("content-type") ?? "";
  const size = Number(request.headers.get("content-length"));
  if (!localStorage.acceptsUpload(key, contentType, size, Number(query.get("expires")), query.get("signature") ?? "")) {
    return new Response(null, { status: 403 });
  }
  const data = Buffer.from(await request.arrayBuffer());
  if (data.length !== size) return new Response(null, { status: 400 });
  await localStorage.write(key, data, contentType);
  return new Response(null, { status: 200 });
}
