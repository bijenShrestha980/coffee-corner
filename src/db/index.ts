import "server-only";

import { drizzle, type NodePgDatabase, type NodePgTransaction } from "drizzle-orm/node-postgres";
import type { ExtractTablesWithRelations } from "drizzle-orm";
import { Pool } from "pg";

import { env } from "@/env";
import { keepQueryValuesPrivate } from "./private-errors";
import * as schema from "./schema";

type Schema = typeof schema;
export type Database = NodePgDatabase<Schema>;
export type Transaction = NodePgTransaction<Schema, ExtractTablesWithRelations<Schema>>;
/** Services accept either, so they can take part in a caller's transaction. */
export type Executor = Database | Transaction;

// Development reloads modules on every change. Keeping the pool on globalThis avoids leaking connections.
const store = globalThis as typeof globalThis & { __coffeeCornerPool?: Pool };

function createPool() {
  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });
  // Neon closes idle connections when it sleeps. Without this listener that would crash the process.
  pool.on("error", (error) => console.error("Idle database connection closed:", error.message));
  return pool;
}

keepQueryValuesPrivate();
export const pool = (store.__coffeeCornerPool ??= createPool());
export const db: Database = drizzle(pool, { schema, casing: "snake_case" });
export { schema };
