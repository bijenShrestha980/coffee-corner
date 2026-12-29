import { text, timestamp, uuid } from "drizzle-orm/pg-core";

export const id = () => uuid().primaryKey().defaultRandom();
export const moment = () => timestamp({ withTimezone: true });

export const timestamps = {
  createdAt: moment().notNull().defaultNow(),
  updatedAt: moment()
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/** Set instead of deleting the row, so staff can restore it. */
export const softDelete = { deletedAt: moment() };

/** Overrides for the page title and description. The normal title and summary are used when these are empty. */
export const seo = { seoTitle: text(), seoDescription: text() };
