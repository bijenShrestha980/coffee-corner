import { requirePermission } from "@/auth/staff";
import { assertSameOrigin, readJson, respond } from "@/server/api";
import { startUpload, uploadRequest } from "@/server/media";
import { enforceRateLimit } from "@/server/rate-limit";

/** Starts an image upload. The reply says where the browser should send the file. */
export function POST(request: Request) {
  return respond(async () => {
    assertSameOrigin(request);
    const staff = await requirePermission("media.manage");
    await enforceRateLimit("upload", staff.id, { max: 100, windowSeconds: 600 });
    return startUpload(await readJson(request, uploadRequest), staff.id);
  });
}
