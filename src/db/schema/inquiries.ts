import { index, pgEnum, pgTable, text, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";
import { id, moment, softDelete, timestamps } from "./columns";
import { courses } from "./courses";

export const inquiryStatus = pgEnum("inquiry_status", ["new", "in_progress", "answered", "closed", "spam"]);

export const inquiries = pgTable(
  "inquiries",
  {
    id: id(),
    name: text().notNull(),
    email: text().notNull(),
    phone: text(),
    subject: text().notNull(),
    message: text().notNull(),
    courseId: uuid().references(() => courses.id, { onDelete: "set null" }),
    status: inquiryStatus().notNull().default("new"),
    /** When the visitor accepted the privacy policy. */
    consentedAt: moment().notNull(),
    ...timestamps,
    ...softDelete,
  },
  (t) => [index().on(t.status, t.createdAt), index().on(t.createdAt), index().on(t.email)],
);

export const inquiryNotes = pgTable(
  "inquiry_notes",
  {
    id: id(),
    inquiryId: uuid()
      .notNull()
      .references(() => inquiries.id, { onDelete: "cascade" }),
    authorId: uuid().references(() => users.id, { onDelete: "set null" }),
    body: text().notNull(),
    ...timestamps,
  },
  (t) => [index().on(t.inquiryId, t.createdAt)],
);
