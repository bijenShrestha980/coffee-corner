import { requirePermission } from "@/auth/staff";
import { listMedia } from "@/server/admin/media";
import { readPage } from "@/server/admin/query";
import { assertSameOrigin, readJson, respond } from "@/server/api";
import { startUpload, uploadRequest } from "@/server/media";
import { enforceRateLimit } from "@/server/rate-limit";

/** The image library, for the image picker. */
export function GET(request: Request) {
  return respond(async () => {
    await requirePermission("media.manage");
    const query = new URL(request.url).searchParams;
    return listMedia({ q: (query.get("q") ?? "").trim().slice(0, 200), page: readPage(query.get("page") ?? "") });
  });
}

/** Starts an image upload. The reply says where the browser should send the file. */
export function POST(request: Request) {
  return respond(async () => {
    assertSameOrigin(request);
    const staff = await requirePermission("media.manage");
    await enforceRateLimit("upload", staff.id, { max: 100, windowSeconds: 600 });
    return startUpload(await readJson(request, uploadRequest), staff.id);
  });
}
