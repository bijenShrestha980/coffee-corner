import { sql } from "drizzle-orm";
import { check, index, integer, pgEnum, pgTable, text, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";
import { id, moment, timestamps } from "./columns";

export const mediaStatus = pgEnum("media_status", ["pending", "ready"]);

export const mediaAssets = pgTable(
  "media_assets",
  {
    id: id(),
    /** "pending" until the server has opened the uploaded file and confirmed it is an image. */
    status: mediaStatus().notNull().default("pending"),
    storageKey: text().notNull().unique(),
    originalName: text().notNull(),
    mimeType: text().notNull(),
    sizeBytes: integer().notNull(),
    width: integer(),
    height: integer(),
    alt: text().notNull().default(""),
    uploadedBy: uuid().references(() => users.id, { onDelete: "set null" }),
    readyAt: moment(),
    ...timestamps,
  },
  (t) => [
    index().on(t.status, t.createdAt),
    check("media_ready_has_dimensions", sql`${t.status} = 'pending' or (${t.width} > 0 and ${t.height} > 0)`),
  ],
);
