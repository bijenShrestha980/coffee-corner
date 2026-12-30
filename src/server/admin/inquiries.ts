import "server-only";

import { and, desc, eq, isNotNull, isNull } from "drizzle-orm";
import { z } from "zod";

import type { Staff } from "@/auth/staff";
import { db } from "@/db";
import { courses, inquiries, inquiryStatus } from "@/db/schema";
import { inquiryStatusLabels } from "@/features/admin/labels";
import { formatDateTime } from "@/lib/dates";
import { logActivity } from "@/server/activity";
import { emailInquiryStaff, emailInquiryVisitor } from "@/server/inquiries";
import { gone, parseInput } from "./action";
import { toCsv } from "./csv";
import { contains, oneOf, pageSize } from "./query";
import { getTrail, listNotes } from "./visitors";

export type InquiryFilters = { q: string; status: string; course: string; view: string };

function matching({ q, status, course, view }: InquiryFilters) {
  const courseId = z.uuid().safeParse(course).data;
  const chosen = oneOf(status, inquiryStatus.enumValues);
  return and(
    view === "archived" ? isNotNull(inquiries.deletedAt) : isNull(inquiries.deletedAt),
    chosen ? eq(inquiries.status, chosen) : undefined,
    courseId ? eq(inquiries.courseId, courseId) : undefined,
    contains(q, inquiries.name, inquiries.email, inquiries.phone, inquiries.subject, inquiries.message),
  );
}

const listColumns = { id: inquiries.id, name: inquiries.name, email: inquiries.email, phone: inquiries.phone, subject: inquiries.subject, status: inquiries.status, createdAt: inquiries.createdAt, course: courses.title };

export async function listInquiries(filters: InquiryFilters, page = 1, limit = pageSize) {
  const where = matching(filters);
  const [rows, total] = await Promise.all([
    db
      .select(listColumns)
      .from(inquiries)
      .leftJoin(courses, eq(courses.id, inquiries.courseId))
      .where(where)
      .orderBy(desc(inquiries.createdAt), desc(inquiries.id))
      .limit(limit)
      .offset((page - 1) * limit),
    db.$count(inquiries, where),
  ]);
  return { rows, total };
}

/** Courses that at least one enquiry is about, for the filter. */
export const listInquiryCourses = () => db.selectDistinct({ id: courses.id, title: courses.title }).from(inquiries).innerJoin(courses, eq(courses.id, inquiries.courseId)).orderBy(courses.title);

export async function getInquiry(id: string) {
  const [row] = await db.select({ inquiry: inquiries, course: { title: courses.title, slug: courses.slug } }).from(inquiries).leftJoin(courses, eq(courses.id, inquiries.courseId)).where(eq(inquiries.id, id));
  if (!row) return null;
  const [notes, trail] = await Promise.all([listNotes("inquiry", id), getTrail("inquiry", id)]);
  return { ...row.inquiry, course: row.course, notes, ...trail };
}

const statusSchema = z.enum(inquiryStatus.enumValues, "Choose a status.");

export async function setInquiryStatus(id: string, value: unknown, staff: Staff) {
  const status = parseInput(statusSchema, value);
  await db.transaction(async (tx) => {
    const [row] = await tx.select({ status: inquiries.status }).from(inquiries).where(eq(inquiries.id, id)).for("update");
    if (!row) throw gone();
    if (row.status === status) return;
    await tx.update(inquiries).set({ status }).where(eq(inquiries.id, id));
    await logActivity({ actorId: staff.id, action: "inquiry.status_changed", entity: { type: "inquiry", id }, details: { from: row.status, to: status } }, tx);
  });
}

/** Sends one of the two automatic emails again, for example after a failure. */
export async function resendInquiryEmail(id: string, template: unknown, staff: Staff) {
  const which = parseInput(z.enum(["inquiry-staff", "inquiry-received"]), template);
  const ok = await (which === "inquiry-staff" ? emailInquiryStaff(id) : emailInquiryVisitor(id));
  if (ok === null) throw gone();
  await logActivity({ actorId: staff.id, action: "inquiry.email_resent", entity: { type: "inquiry", id }, details: { template: which } });
  return ok;
}

const exportLimit = 10_000;

/** The same filters as the list. Taking personal data out of the system is recorded. */
export async function exportInquiries(filters: InquiryFilters, staff: Staff) {
  const rows = await db
    .select({ inquiry: inquiries, course: courses.title })
    .from(inquiries)
    .leftJoin(courses, eq(courses.id, inquiries.courseId))
    .where(matching(filters))
    .orderBy(desc(inquiries.createdAt))
    .limit(exportLimit);
  await logActivity({ actorId: staff.id, action: "inquiry.exported", details: { count: rows.length } });
  return toCsv(
    ["Received", "Status", "Name", "Email", "Phone", "Course", "Subject", "Message"],
    rows.map(({ inquiry, course }) => [formatDateTime(inquiry.createdAt), inquiryStatusLabels[inquiry.status], inquiry.name, inquiry.email, inquiry.phone, course, inquiry.subject, inquiry.message]),
  );
}

