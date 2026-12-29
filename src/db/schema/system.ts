import { bigserial, index, integer, jsonb, pgEnum, pgTable, text, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";
import { id, moment, timestamps } from "./columns";

/** One row per recipient, so each person has their own read state. */
export const notifications = pgTable(
  "notifications",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text().notNull(),
    title: text().notNull(),
    body: text().notNull().default(""),
    /** Path inside the admin, such as /admin/inquiries/123. */
    href: text(),
    readAt: moment(),
    createdAt: moment().notNull().defaultNow(),
  },
  (t) => [index().on(t.userId, t.readAt, t.createdAt)],
);

/** Audit history. A trigger in drizzle/0001_guards.sql stops rows from being edited. */
export const activityLogs = pgTable(
  "activity_logs",
  {
    id: bigserial({ mode: "number" }).primaryKey(),
    /** Null for visitors and failed sign-ins, or after the person's account is deleted. */
    actorId: uuid().references(() => users.id, { onDelete: "set null" }),
    action: text().notNull(),
    entityType: text(),
    entityId: text(),
    details: jsonb().$type<Record<string, unknown>>().notNull().default({}),
    createdAt: moment().notNull().defaultNow(),
  },
  (t) => [index().on(t.createdAt), index().on(t.entityType, t.entityId, t.createdAt), index().on(t.actorId, t.createdAt)],
);

export const emailStatus = pgEnum("email_status", ["sending", "sent", "failed"]);

/** What was sent to whom, and whether it worked. Message bodies are not stored: some carry one-time links. */
export const emailMessages = pgTable(
  "email_messages",
  {
    id: id(),
    template: text().notNull(),
    recipient: text().notNull(),
    subject: text().notNull(),
    status: emailStatus().notNull().default("sending"),
    provider: text().notNull(),
    providerMessageId: text(),
    error: text(),
    entityType: text(),
    entityId: text(),
    ...timestamps,
  },
  (t) => [index().on(t.status, t.createdAt), index().on(t.entityType, t.entityId)],
);

/** Request counters for public forms and sign-in. Keys are hashed, so no address or email is stored here. */
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text().primaryKey(),
    count: integer().notNull(),
    resetsAt: moment().notNull(),
  },
  (t) => [index().on(t.resetsAt)],
);
