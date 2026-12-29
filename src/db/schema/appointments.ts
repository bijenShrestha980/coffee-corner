import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, pgEnum, pgTable, text, time, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";
import { id, moment, softDelete, timestamps } from "./columns";

export const appointmentStatus = pgEnum("appointment_status", [
  "pending",
  "confirmed",
  "rescheduled",
  "completed",
  "cancelled",
  "rejected",
]);
export const contactMethod = pgEnum("contact_method", ["email", "phone", "whatsapp"]);

export const appointmentTypes = pgTable(
  "appointment_types",
  {
    id: id(),
    name: text().notNull(),
    description: text().notNull().default(""),
    durationMinutes: integer().notNull().default(30),
    position: integer().notNull().default(0),
    isActive: boolean().notNull().default(true),
    ...timestamps,
  },
  (t) => [check("appointment_type_duration", sql`${t.durationMinutes} between 5 and 480`)],
);

/** Weekly opening windows, in the school's own time zone. A day may have several. */
export const appointmentAvailability = pgTable(
  "appointment_availability",
  {
    id: id(),
    /** 0 is Sunday, 6 is Saturday. */
    weekday: integer().notNull(),
    startsAt: time().notNull(),
    endsAt: time().notNull(),
    /** How many appointments may run at the same time. */
    capacity: integer().notNull().default(1),
    ...timestamps,
  },
  (t) => [
    index().on(t.weekday),
    check("availability_weekday", sql`${t.weekday} between 0 and 6`),
    check("availability_order", sql`${t.startsAt} < ${t.endsAt}`),
    check("availability_capacity", sql`${t.capacity} between 1 and 50`),
  ],
);

/** Holidays and other closed days. */
export const appointmentBlockedDates = pgTable("appointment_blocked_dates", {
  id: id(),
  date: date().notNull().unique(),
  reason: text().notNull().default(""),
  createdBy: uuid().references(() => users.id, { onDelete: "set null" }),
  ...timestamps,
});

/**
 * Double booking is impossible at the database level: the "appointments_no_overlap" exclusion constraint
 * rejects two active appointments that share a seat and overlap in time. Drizzle cannot describe exclusion
 * constraints, so it lives in drizzle/0001_guards.sql.
 */
export const appointments = pgTable(
  "appointments",
  {
    id: id(),
    typeId: uuid()
      .notNull()
      .references(() => appointmentTypes.id, { onDelete: "restrict" }),
    name: text().notNull(),
    email: text().notNull(),
    phone: text(),
    contactMethod: contactMethod().notNull().default("email"),
    message: text().notNull().default(""),
    startsAt: moment().notNull(),
    endsAt: moment().notNull(),
    /** Which of the parallel places this appointment takes, starting at 1. */
    seat: integer().notNull().default(1),
    status: appointmentStatus().notNull().default("pending"),
    consentedAt: moment().notNull(),
    ...timestamps,
    ...softDelete,
  },
  (t) => [
    index().on(t.startsAt),
    index().on(t.status, t.startsAt),
    index().on(t.typeId),
    check("appointment_order", sql`${t.startsAt} < ${t.endsAt}`),
    check("appointment_seat", sql`${t.seat} >= 1`),
  ],
);

export const appointmentNotes = pgTable(
  "appointment_notes",
  {
    id: id(),
    appointmentId: uuid()
      .notNull()
      .references(() => appointments.id, { onDelete: "cascade" }),
    authorId: uuid().references(() => users.id, { onDelete: "set null" }),
    body: text().notNull(),
    ...timestamps,
  },
  (t) => [index().on(t.appointmentId, t.createdAt)],
);
