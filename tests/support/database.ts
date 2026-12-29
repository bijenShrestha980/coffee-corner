import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll, vi } from "vitest";

import { databaseUrl, templateName, withServer } from "./connection";

// Runs before the test file is imported, so src/env.ts sees these values.
const name = `coffee_corner_test_${randomBytes(6).toString("hex")}`;
await withServer((server) => server.query(`create database ${name} template ${templateName}`));
const directory = mkdtempSync(path.join(tmpdir(), "coffee-corner-"));

Object.assign(process.env, {
  DATABASE_URL: databaseUrl(name),
  BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
  BETTER_AUTH_URL: "http://localhost:3000",
  LOCAL_SERVICES: "true",
  LOCAL_DATA_DIR: directory,
});
vi.spyOn(console, "info").mockImplementation(() => {});

afterAll(async () => {
  const { pool } = await import("../../src/db");
  await pool.end();
  rmSync(directory, { recursive: true, force: true });
});
