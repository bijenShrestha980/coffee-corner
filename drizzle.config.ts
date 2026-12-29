import { defineConfig } from "drizzle-kit";

/** Only used by `pnpm db:generate`, which compares src/db/schema with ./drizzle and writes a new migration. */
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  casing: "snake_case",
});
