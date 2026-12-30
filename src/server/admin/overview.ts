import "server-only";

import { and, count, desc, eq, gte, inArray, isNull, lte, sql } from "drizzle-orm";

import type { Staff } from "@/auth/staff";
import { db } from "@/db";
import { activityLogs, appointments, appointmentTypes, blogPosts, emailMessages, inquiries, newsPosts, notifications, users } from "@/db/schema";
import { activeStatuses } from "@/server/appointments";
import { contains, pageSize } from "./query";

/** Each part is only loaded when the person's role includes it. */
export async function getOverview(staff: Staff) {
  const may = (permission: string) => staff.permissions.has(permission);
  const [inquiryPart, appointmentPart, blog, news, activity] = await Promise.all([
    may("inquiries.manage") ? inquiryOverview() : null,
    may("appointments.manage") ? appointmentOverview() : null,
    may("blog.manage") ? countPublished(blogPosts) : null,
    may("news.manage") ? countPublished(newsPosts as unknown as typeof blogPosts) : null,
    may("activity.view") ? listActivity({ q: "", area: "", person: "" }, 1, 8) : null,
  ]);
  return { inquiries: inquiryPart, appointments: appointmentPart, blog, news, activity: activity?.rows ?? null };
}

async function inquiryOverview() {
  const kept = isNull(inquiries.deletedAt);
  const [total, open, recent] = await Promise.all([
    db.$count(inquiries, kept),
    db.$count(inquiries, and(kept, inArray(inquiries.status, ["new", "in_progress"]))),
    db.select({ id: inquiries.id, name: inquiries.name, subject: inquiries.subject, status: inquiries.status, createdAt: inquiries.createdAt }).from(inquiries).where(kept).orderBy(desc(inquiries.createdAt)).limit(5),
  ]);
  return { total, open, recent };
}

async function appointmentOverview() {
  const kept = isNull(appointments.deletedAt);
  const [total, upcoming, waiting, recent] = await Promise.all([
    db.$count(appointments, kept),
    db.$count(appointments, and(kept, inArray(appointments.status, [...activeStatuses]), gte(appointments.startsAt, sql`now()`))),
    db.$count(appointments, and(kept, eq(appointments.status, "pending"), gte(appointments.startsAt, sql`now()`))),
    db
      .select({ id: appointments.id, name: appointments.name, status: appointments.status, startsAt: appointments.startsAt, type: appointmentTypes.name })
      .from(appointments)
      .innerJoin(appointmentTypes, eq(appointmentTypes.id, appointments.typeId))
      .where(kept)
      .orderBy(desc(appointments.createdAt))
      .limit(5),
  ]);
  return { total, upcoming, waiting, recent };
}

const countPublished = (posts: typeof blogPosts) => db.$count(posts, and(eq(posts.status, "published"), isNull(posts.deletedAt), lte(posts.publishedAt, sql`now()`)));

/** Groups of actions for the filter on the activity page, as the first part of the action name. */
export const activityAreas = {
  "sign-in": { label: "Sign-in", prefixes: ["auth"] },
  staff: { label: "Staff and roles", prefixes: ["staff", "role"] },
  inquiries: { label: "Enquiries", prefixes: ["inquiry"] },
  appointments: { label: "Appointments", prefixes: ["appointment", "appointmentType", "availability"] },
  content: { label: "Content", prefixes: ["course", "courseCategory", "instructor", "testimonial", "statistic", "galleryImage", "galleryCategory", "blogPost", "blogCategory", "blogTag", "newsPost", "newsCategory", "page", "media"] },
  settings: { label: "Settings", prefixes: ["settings"] },
} as const;

export async function listActivity({ q, area, person }: { q: string; area: string; person: string }, page: number, limit = pageSize) {
  const group = Object.hasOwn(activityAreas, area) ? activityAreas[area as keyof typeof activityAreas] : null;
  const where = and(
    group ? inArray(sql`split_part(${activityLogs.action}, '.', 1)`, [...group.prefixes]) : undefined,
    /^[0-9a-f-]{36}$/.test(person) ? eq(sql`${activityLogs.actorId}::text`, person) : undefined,
    contains(q, sql`${activityLogs.details}->>'title'`),
  );
  const [rows, [counted]] = await Promise.all([
    db
      .select({ id: activityLogs.id, action: activityLogs.action, entityType: activityLogs.entityType, entityId: activityLogs.entityId, details: activityLogs.details, createdAt: activityLogs.createdAt, actor: users.name })
      .from(activityLogs)
      .leftJoin(users, eq(users.id, activityLogs.actorId))
      .where(where)
      .orderBy(desc(activityLogs.id))
      .limit(limit)
      .offset((page - 1) * limit),
    db.select({ total: count() }).from(activityLogs).where(where),
  ]);
  return { rows, total: counted?.total ?? 0 };
}
export type ActivityEntry = Awaited<ReturnType<typeof listActivity>>["rows"][number];

/* Notices for one person */

export const countUnread = (userId: string) => db.$count(notifications, and(eq(notifications.userId, userId), isNull(notifications.readAt)));

export async function listNotifications(userId: string, page: number) {
  const where = eq(notifications.userId, userId);
  const [rows, total] = await Promise.all([
    db
      .select()
      .from(notifications)
      .where(where)
      .orderBy(desc(notifications.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.$count(notifications, where),
  ]);
  return { rows, total };
}

/** Without `href`, marks everything. */
export async function markNotificationsRead(userId: string, href?: string) {
  const changed = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt), href ? eq(notifications.href, href) : undefined))
    .returning({ id: notifications.id });
  return changed.length;
}

/** The latest emails and whether they went out, for the settings page. */
export const listDeliveries = () => db.select().from(emailMessages).orderBy(desc(emailMessages.createdAt)).limit(20);
