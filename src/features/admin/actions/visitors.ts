"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";

import type { Permission } from "@/auth/permissions";
import type { Staff } from "@/auth/staff";
import { gone, readId, staffAction } from "@/server/admin/action";
import { type Announcement, announceChange, changeAppointmentStatus, closeDates, reopenDate, rescheduleAppointment, saveWeeklyHours } from "@/server/admin/appointments";
import { resendInquiryEmail, setInquiryStatus } from "@/server/admin/inquiries";
import { addNote, eraseVisitorEntry, setArchived, type VisitorKind } from "@/server/admin/visitors";

const permissions: Record<VisitorKind, Permission> = { inquiry: "inquiries.manage", appointment: "appointments.manage" };

/** For steps that enquiries and appointments share. */
async function entryAction<T>(kind: unknown, id: unknown, work: (kind: VisitorKind, id: string, staff: Staff) => Promise<T>) {
  if (kind !== "inquiry" && kind !== "appointment") return { ok: false as const, message: gone().message, errors: {} };
  return staffAction(permissions[kind], async (staff) => {
    const result = await work(kind, readId(id), staff);
    revalidatePath("/admin", "layout");
    return result;
  });
}

export async function addNoteAction(kind: unknown, id: unknown, input: unknown) {
  return entryAction(kind, id, (kind, id, staff) => addNote(kind, id, input, staff));
}

export async function setArchivedAction(kind: unknown, id: unknown, archived: unknown) {
  return entryAction(kind, id, (kind, id, staff) => setArchived(kind, id, archived === true, staff));
}

export async function eraseEntryAction(kind: unknown, id: unknown) {
  return entryAction(kind, id, (kind, id, staff) => eraseVisitorEntry(kind, id, staff));
}

export async function setInquiryStatusAction(id: unknown, status: unknown) {
  return entryAction("inquiry", id, (_kind, id, staff) => setInquiryStatus(id, status, staff));
}

export async function resendInquiryEmailAction(id: unknown, template: unknown) {
  return entryAction("inquiry", id, (_kind, id, staff) => resendInquiryEmail(id, template, staff));
}

/** Saves first, then emails the visitor once the reply is on its way. */
async function changeAppointment(id: unknown, work: (id: string, staff: Staff) => Promise<Announcement>) {
  return entryAction("appointment", id, async (_kind, id, staff) => {
    const announcement = await work(id, staff);
    after(() => announceChange(announcement));
    return { emailed: announcement !== null };
  });
}

export async function changeAppointmentStatusAction(id: unknown, input: unknown) {
  return changeAppointment(id, (id, staff) => changeAppointmentStatus(id, input, staff));
}

export async function rescheduleAppointmentAction(id: unknown, input: unknown) {
  return changeAppointment(id, (id, staff) => rescheduleAppointment(id, input, staff));
}

export async function saveWeeklyHoursAction(input: unknown) {
  return staffAction("appointments.manage", async (staff) => {
    await saveWeeklyHours(input, staff);
    revalidatePath("/admin/appointments", "layout");
  });
}

export async function closeDatesAction(input: unknown) {
  return staffAction("appointments.manage", async (staff) => {
    const result = await closeDates(input, staff);
    revalidatePath("/admin/appointments", "layout");
    return result;
  });
}

export async function reopenDateAction(id: unknown) {
  return staffAction("appointments.manage", async (staff) => {
    await reopenDate(readId(id), staff);
    revalidatePath("/admin/appointments", "layout");
  });
}
