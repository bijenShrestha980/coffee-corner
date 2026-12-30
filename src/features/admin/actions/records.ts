"use server";

import { after } from "next/server";
import { z } from "zod";

import type { Staff } from "@/auth/staff";
import { isRecordKind, type RecordKind, recordKinds } from "@/features/admin/kinds";
import type { ActionResult } from "@/features/admin/result";
import { gone, parseInput, readId, staffAction } from "@/server/admin/action";
import { addGalleryImages, destroyRecord, moveRecord, recordPermission, removeRecord, restoreRecord, type SavedRecord, saveRecord } from "@/server/admin/records";
import { refreshSite } from "@/server/admin/refresh";
import { notifyStaff } from "@/server/notifications";
import { getSettings } from "@/server/settings";

/* Arguments are `unknown` because anyone can call an action with anything. */

async function recordAction<T>(kind: unknown, work: (kind: RecordKind, staff: Staff) => Promise<T>): Promise<ActionResult<T>> {
  if (!isRecordKind(kind)) return { ok: false, message: gone().message, errors: {} };
  return staffAction(recordPermission(kind), async (staff) => {
    const result = await work(kind, staff);
    refreshSite();
    return result;
  });
}

export async function saveRecordAction(kind: unknown, id: unknown, input: unknown): Promise<ActionResult<SavedRecord>> {
  return recordAction(kind, async (kind, staff) => {
    const saved = await saveRecord(kind, id === null ? null : readId(id), input, staff);
    if (saved.wentLive) after(() => announcePublication(kind, saved, staff));
    return saved;
  });
}

const adminPaths: Partial<Record<RecordKind, string>> = { course: "courses", blogPost: "blog", newsPost: "news" };

/** Tells colleagues who look after the same content. */
async function announcePublication(kind: RecordKind, { id, title }: SavedRecord, staff: Staff) {
  const { pushOnPublish } = await getSettings("notifications");
  const noun = recordKinds[kind].one;
  await notifyStaff({
    permission: recordPermission(kind),
    except: staff.id,
    kind: "published",
    title: `${staff.name} published a ${noun}`,
    body: title,
    href: `/admin/${adminPaths[kind]}/${id}`,
    push: pushOnPublish ? { title: "Website updated", body: `A ${noun} was published.` } : undefined,
  });
}

export async function removeRecordAction(kind: unknown, id: unknown) {
  return recordAction(kind, (kind, staff) => removeRecord(kind, readId(id), staff));
}

export async function restoreRecordAction(kind: unknown, id: unknown) {
  return recordAction(kind, (kind, staff) => restoreRecord(kind, readId(id), staff));
}

export async function destroyRecordAction(kind: unknown, id: unknown) {
  return recordAction(kind, (kind, staff) => destroyRecord(kind, readId(id), staff));
}

export async function moveRecordAction(kind: unknown, id: unknown, direction: unknown) {
  return recordAction(kind, (kind, staff) => moveRecord(kind, readId(id), parseInput(z.enum(["first", "up", "down"]), direction), staff));
}

export async function addGalleryImagesAction(input: unknown) {
  return staffAction("gallery.manage", async (staff) => {
    const added = await addGalleryImages(input, staff);
    refreshSite();
    return added;
  });
}
