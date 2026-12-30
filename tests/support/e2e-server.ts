/**
 * Builds and serves the site for browser tests, with its own database full of sample content and its own folder
 * for emails and uploads. The build is needed because public pages are made from the database ahead of time.
 */
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { rmSync } from "node:fs";
import path from "node:path";

import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

import { databaseUrl, withServer } from "./connection";
import { testDevices } from "./devices";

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
const { addSampleContent } = await import("../../src/db/sample");
const db = drizzle(pool, { schema, casing: "snake_case" });
await migrate(db, { migrationsFolder: "drizzle" });
await seedEssentials(db);
await addSampleContent();
for (const device of testDevices) {
  await inviteStaff("console", { name: `Owner ${device}`, email: `owner-${device}@example.com`, role: "super_admin" });
  await inviteStaff("console", { name: `Manager ${device}`, email: `manager-${device}@example.com`, role: "super_admin" });
  await inviteStaff("console", { name: `Editor ${device}`, email: `editor-${device}@example.com`, role: "editor" });
  await inviteStaff("console", { name: `Writer ${device}`, email: `writer-${device}@example.com`, role: "editor" });
}
await pool.end();

const next = path.resolve("node_modules/next/dist/bin/next");
// E2E_REUSE_BUILD=1 skips the build when only the tests have changed.
if (!process.env.E2E_REUSE_BUILD) {
  const build = spawnSync(process.execPath, [next, "build"], { encoding: "utf8" });
  if (build.status !== 0) {
    console.error(build.stdout, build.stderr);
    process.exit(1);
  }
}
const server = spawn(process.execPath, [next, "start", "--port", port], { stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => server.kill());
server.on("exit", (code) => process.exit(code ?? 0));
