import "server-only";

import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { courses, inquiries } from "@/db/schema";
import { inquiryReceivedEmail, inquiryStaffEmail } from "@/emails/inquiry";
import { isPublicCourse } from "./content/courses";
import { sendEmail } from "./email";
import { getEmailBrand } from "./email/brand";
import { notifyStaff } from "./notifications";
import { enforceRateLimit } from "./rate-limit";
import { getSettings } from "./settings";
import { message, visitorFields } from "./visitor";

export const inquiryFields = ["name", "email", "phone", "courseId", "subject", "message", "consent"] as const;

export const inquirySchema = z.object({
  ...visitorFields,
  courseId: z.union([z.literal(""), z.uuid("Choose a course from the list.")]).transform((value) => value || null),
  subject: z
    .string()
    .transform((value) => value.replace(/\s+/g, " ").trim())
    .pipe(z.string().min(1, "Enter a subject.").max(150, "Use at most 150 characters.")),
  message: message(4000).pipe(z.string().min(10, "Tell us a little more, at least 10 characters.")),
});

export async function createInquiry({ consent: _consent, courseId, ...input }: z.output<typeof inquirySchema>) {
  await enforceRateLimit("inquiry-email", input.email, { max: 5, windowSeconds: 86_400 });
  // A course that was unpublished while the visitor was typing is dropped, not refused.
  const [course] = courseId ? await db.select({ id: courses.id }).from(courses).where(and(eq(courses.id, courseId), isPublicCourse)) : [];
  const [created] = await db
    .insert(inquiries)
    .values({ ...input, courseId: course?.id ?? null, consentedAt: new Date() })
    .returning({ id: inquiries.id });
  return created!;
}

/** Runs after the visitor has their answer. The enquiry is already saved, so a failed email loses nothing. */
export async function announceInquiry(id: string) {
  const [row] = await db.select({ inquiry: inquiries, course: courses.title }).from(inquiries).leftJoin(courses, eq(courses.id, inquiries.courseId)).where(eq(inquiries.id, id));
  if (!row) return;
  const { inquiry, course } = row;
  const [brand, { notifyAddress }, { pushOnInquiry }] = await Promise.all([getEmailBrand(), getSettings("email"), getSettings("notifications")]);
  const entity = { type: "inquiry", id };
  await Promise.all([
    sendEmail({ to: notifyAddress, template: "inquiry-staff", content: inquiryStaffEmail(brand, { ...inquiry, course }), replyTo: inquiry.email, entity }),
    sendEmail({ to: inquiry.email, template: "inquiry-received", content: inquiryReceivedEmail(brand, { name: inquiry.name, course }), replyTo: notifyAddress, entity }),
    notifyStaff({
      permission: "inquiries.manage",
      kind: "inquiry",
      title: `New enquiry from ${inquiry.name}`,
      body: inquiry.subject,
      href: `/admin/inquiries/${id}`,
      push: pushOnInquiry ? { title: "New enquiry", body: "Open the admin to read it." } : undefined,
    }),
  ]);
}
