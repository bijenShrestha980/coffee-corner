import { z } from "zod";

import { requirePermission } from "@/auth/staff";
import { findMediaUse } from "@/server/admin/media";
import { assertSameOrigin, respond } from "@/server/api";
import { AppError } from "@/server/errors";
import { deleteMedia, finishUpload } from "@/server/media";

type Context = { params: Promise<{ id: string }> };

async function readId({ params }: Context) {
  const { success, data } = z.uuid().safeParse((await params).id);
  if (!success) throw new AppError("not_found", "That image no longer exists.");
  return data;
}

/** Where an image is used. */
export function GET(_request: Request, context: Context) {
  return respond(async () => {
    await requirePermission("media.manage");
    return { uses: await findMediaUse(await readId(context)) };
  });
}

/** Finishes an upload once the browser has sent the file. */
export function POST(request: Request, context: Context) {
  return respond(async () => {
    assertSameOrigin(request);
    const staff = await requirePermission("media.manage");
    return finishUpload(await readId(context), staff.id);
  });
}

export function DELETE(request: Request, context: Context) {
  return respond(async () => {
    assertSameOrigin(request);
    const staff = await requirePermission("media.manage");
    await deleteMedia(await readId(context), staff.id);
  });
}
