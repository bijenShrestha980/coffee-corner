import "server-only";

import { and, asc, desc, eq } from "drizzle-orm";
import { z } from "zod";

import type { Staff } from "@/auth/staff";
import { db } from "@/db";
import { activityLogs, appointmentNotes, appointments, emailMessages, inquiries, inquiryNotes, notifications, users } from "@/db/schema";
import { logActivity } from "@/server/activity";
import { activeStatuses } from "@/server/appointments";
import { AppError } from "@/server/errors";
import { gone, parseInput } from "./action";

/* What enquiries and appointments have in common: notes, history, archive and permanent deletion. */

export type VisitorKind = "inquiry" | "appointment";

const paths = { inquiry: "inquiries", appointment: "appointments" } as const;
export const visitorHref = (kind: VisitorKind, id: string) => `/admin/${paths[kind]}/${id}`;

const noteSchema = z.object({ body: z.string().trim().min(1, "Write a note first.").max(4000, "Use at most 4000 characters.") });

/** Notes are for staff only. Visitors never see them. */
export async function addNote(kind: VisitorKind, id: string, input: unknown, staff: Staff) {
  const { body } = parseInput(noteSchema, input);
  await db.transaction(async (tx) => {
    const table = kind === "inquiry" ? inquiries : appointments;
    const [row] = await tx.select({ id: table.id }).from(table).where(eq(table.id, id)).for("update");
    if (!row) throw gone();
    if (kind === "inquiry") await tx.insert(inquiryNotes).values({ inquiryId: id, authorId: staff.id, body });
    else await tx.insert(appointmentNotes).values({ appointmentId: id, authorId: staff.id, body });
    await logActivity({ actorId: staff.id, action: `${kind}.note_added`, entity: { type: kind, id } }, tx);
  });
}

export async function listNotes(kind: VisitorKind, id: string) {
  if (kind === "inquiry") {
    return db
      .select({ id: inquiryNotes.id, body: inquiryNotes.body, createdAt: inquiryNotes.createdAt, author: users.name })
      .from(inquiryNotes)
      .leftJoin(users, eq(users.id, inquiryNotes.authorId))
      .where(eq(inquiryNotes.inquiryId, id))
      .orderBy(asc(inquiryNotes.createdAt));
  }
  return db
    .select({ id: appointmentNotes.id, body: appointmentNotes.body, createdAt: appointmentNotes.createdAt, author: users.name })
    .from(appointmentNotes)
    .leftJoin(users, eq(users.id, appointmentNotes.authorId))
    .where(eq(appointmentNotes.appointmentId, id))
    .orderBy(asc(appointmentNotes.createdAt));
}

/** Everything that happened to one enquiry or appointment, and the emails it caused. */
export async function getTrail(kind: VisitorKind, id: string) {
  const [history, emails] = await Promise.all([
    db
      .select({ id: activityLogs.id, action: activityLogs.action, details: activityLogs.details, createdAt: activityLogs.createdAt, actor: users.name })
      .from(activityLogs)
      .leftJoin(users, eq(users.id, activityLogs.actorId))
      .where(and(eq(activityLogs.entityType, kind), eq(activityLogs.entityId, id)))
      .orderBy(desc(activityLogs.id))
      .limit(100),
    db
      .select({ id: emailMessages.id, template: emailMessages.template, recipient: emailMessages.recipient, subject: emailMessages.subject, status: emailMessages.status, createdAt: emailMessages.createdAt })
      .from(emailMessages)
      .where(and(eq(emailMessages.entityType, kind), eq(emailMessages.entityId, id)))
      .orderBy(desc(emailMessages.createdAt))
      .limit(50),
  ]);
  return { history, emails };
}

/** Archived entries leave the normal lists but can come back. */
export async function setArchived(kind: VisitorKind, id: string, archived: boolean, staff: Staff) {
  await db.transaction(async (tx) => {
    const table = kind === "inquiry" ? inquiries : appointments;
    const [row] = await tx.select({ status: table.status, deletedAt: table.deletedAt }).from(table).where(eq(table.id, id)).for("update");
    if (!row) throw gone();
    if (Boolean(row.deletedAt) === archived) return;
    // An archived appointment no longer holds its time, so the visitor has to be told first.
    if (kind === "appointment" && archived && activeStatuses.some((status) => status === row.status)) {
      throw new AppError("conflict", "This appointment still holds its time. Cancel, reject or complete it first.");
    }
    const deletedAt = archived ? new Date() : null;
    if (kind === "inquiry") await tx.update(inquiries).set({ deletedAt }).where(eq(inquiries.id, id));
    else await tx.update(appointments).set({ deletedAt }).where(eq(appointments.id, id));
    await logActivity({ actorId: staff.id, action: `${kind}.${archived ? "archived" : "restored"}`, entity: { type: kind, id } }, tx);
  });
}

/** Removes the visitor's details everywhere, for example when they ask for it. The log keeps only that it happened. */
export async function eraseVisitorEntry(kind: VisitorKind, id: string, staff: Staff) {
  await db.transaction(async (tx) => {
    const table = kind === "inquiry" ? inquiries : appointments;
    const [row] = await tx.select({ deletedAt: table.deletedAt }).from(table).where(eq(table.id, id)).for("update");
    if (!row) throw gone();
    if (!row.deletedAt) throw new AppError("conflict", "Archive it first.");
    await tx.delete(table).where(eq(table.id, id));
    await tx.delete(emailMessages).where(and(eq(emailMessages.entityType, kind), eq(emailMessages.entityId, id)));
    await tx.delete(notifications).where(eq(notifications.href, visitorHref(kind, id)));
    await logActivity({ actorId: staff.id, action: `${kind}.deleted`, entity: { type: kind, id } }, tx);
  });
}

