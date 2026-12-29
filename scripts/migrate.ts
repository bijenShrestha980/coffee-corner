/**
 * `pnpm db:migrate`: applies new migrations, then adds any roles, permissions and page content that are missing.
 * It is safe to run again. Existing content and changed permissions are left alone.
 */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";

import { seedEssentials } from "../src/db/seed";
import * as schema from "../src/db/schema";

// Neon's pooled address does not suit migrations. DATABASE_URL_UNPOOLED is its direct address.
const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL is not set. Locally, run `pnpm local:up`, which sets everything up.");
  process.exit(1);
}

const client = new Client({ connectionString });
await client.connect();
try {
  // Two deployments at once would otherwise both try to migrate.
  await client.query("select pg_advisory_lock(hashtext('coffee-corner-migrate'))");
  const db = drizzle(client, { schema, casing: "snake_case" });
  await migrate(db, { migrationsFolder: "drizzle" });
  await seedEssentials(db);
  console.info("Database is up to date.");
} finally {
  await client.end();
}
