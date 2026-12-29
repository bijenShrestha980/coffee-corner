/** Serves the production build for browser tests, with its own database and its own folder for emails and uploads. */
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { rmSync } from "node:fs";
import path from "node:path";

import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

import { databaseUrl, withServer } from "./connection";

const port = process.argv[2] ?? "3105";
const database = "coffee_corner_e2e";
const directory = path.resolve("test-results", "e2e-data");

rmSync(directory, { recursive: true, force: true });
await withServer(async (server) => {
  await server.query(`drop database if exists ${database} with (force)`);
  await server.query(`create database ${database}`);
});
Object.assign(process.env, {
  DATABASE_URL: databaseUrl(database),
  BETTER_AUTH_URL: `http://localhost:${port}`,
  BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
  LOCAL_SERVICES: "true",
  LOCAL_DATA_DIR: directory,
});

const { pool, schema } = await import("../../src/db");
const { seedEssentials } = await import("../../src/db/seed");
const { inviteStaff } = await import("../../src/server/staff");
const db = drizzle(pool, { schema, casing: "snake_case" });
await migrate(db, { migrationsFolder: "drizzle" });
await seedEssentials(db);
for (const device of ["desktop", "mobile"]) {
  await inviteStaff("console", { name: `Owner ${device}`, email: `owner-${device}@example.com`, role: "super_admin" });
  await inviteStaff("console", { name: `Editor ${device}`, email: `editor-${device}@example.com`, role: "editor" });
}
await pool.end();

const server = spawn(process.execPath, [path.resolve("node_modules/next/dist/bin/next"), "start", "--port", port], { stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => server.kill());
server.on("exit", (code) => process.exit(code ?? 0));
