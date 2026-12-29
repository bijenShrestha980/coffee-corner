/**
 * Runs the project's own PostgreSQL for development. It uses the PostgreSQL programs already installed on this
 * computer, but keeps its own data folder and port, so other databases on the machine are not touched.
 *
 *   node scripts/local.mjs up     create .env.local if missing, start the database, apply migrations
 *   node scripts/local.mjs stop   stop the database (data is kept)
 *
 * With a DATABASE_URL that points elsewhere, "up" only applies migrations when that server is on this computer.
 */
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";

import pg from "pg";

const windows = process.platform === "win32";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envFile = path.join(root, ".env.local");
const port = 54329;
const name = "coffee_corner";
// Outside the project folder: a sync service such as OneDrive would damage a running database.
const home = path.join(process.env.LOCALAPPDATA ?? path.join(homedir(), ".local", "share"), "coffee-corner");
const data = path.join(home, "postgres");

const stop = (message) => {
  console.error(`\n${message}\n`);
  process.exit(1);
};

function findPrograms() {
  const suffix = windows ? ".exe" : "";
  const base = windows ? path.join(process.env.ProgramFiles ?? "C:\\Program Files", "PostgreSQL") : "/usr/lib/postgresql";
  const versions = existsSync(base) ? readdirSync(base).filter((v) => /^\d+$/.test(v)).sort((a, b) => b - a) : [];
  const folders = [process.env.PG_BIN, ...versions.map((v) => path.join(base, v, "bin")), ...(process.env.PATH ?? "").split(path.delimiter)];
  const folder = folders.find((f) => f && existsSync(path.join(f, `initdb${suffix}`)));
  if (!folder) {
    stop("PostgreSQL was not found. Install version 16 or newer, or set PG_BIN to its bin folder.\nYou can also put the address of any PostgreSQL database in .env.local as DATABASE_URL.");
  }
  return (program) => path.join(folder, program + suffix);
}

const isRunning = (program) => spawnSync(program("pg_ctl"), ["status", "-D", data], { stdio: "ignore" }).status === 0;

async function up() {
  if (!existsSync(envFile)) {
    const password = randomBytes(18).toString("hex");
    writeFileSync(
      envFile,
      [
        "# Made by scripts/local.mjs for this computer only. Never commit it. See .env.example for every setting.",
        `DATABASE_URL=postgresql://${name}:${password}@127.0.0.1:${port}/${name}`,
        `BETTER_AUTH_SECRET=${randomBytes(32).toString("hex")}`,
        "BETTER_AUTH_URL=http://localhost:3000",
        "LOCAL_SERVICES=true",
        "",
      ].join("\n"),
    );
    console.info("Created .env.local with new random secrets.");
  }
  loadEnvFile(envFile);

  const url = new URL(process.env.DATABASE_URL || stop(".env.local has no DATABASE_URL."));
  if (!["127.0.0.1", "localhost"].includes(url.hostname)) {
    console.info("DATABASE_URL points to another server. Run `pnpm db:migrate` yourself when it needs new migrations.");
    return;
  }
  if (url.hostname === "127.0.0.1" && url.port === String(port)) await startOwnDatabase(url);

  const tsx = path.join(root, "node_modules", "tsx", "dist", "cli.mjs");
  const result = spawnSync(process.execPath, [tsx, "--conditions=react-server", path.join(root, "scripts", "migrate.ts")], { cwd: root, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

async function startOwnDatabase(url) {
  const program = findPrograms();
  const password = decodeURIComponent(url.password);
  const isNew = !existsSync(path.join(data, "PG_VERSION"));

  if (isNew) {
    mkdirSync(home, { recursive: true });
    const passwordFile = path.join(home, "first-start.txt");
    writeFileSync(passwordFile, password, { mode: 0o600 });
    try {
      execFileSync(program("initdb"), ["-D", data, "-U", name, "--pwfile", passwordFile, "--auth=scram-sha-256", "--encoding=UTF8", "--locale=C"], { stdio: "ignore" });
    } catch {
      stop(`PostgreSQL could not create its data folder at ${data}.`);
    } finally {
      rmSync(passwordFile, { force: true });
    }
    console.info(`Created a database folder at ${data}`);
  }

  if (!isRunning(program)) {
    // Detached with no shared output: otherwise this script would wait for the server to end.
    spawn(program("pg_ctl"), ["start", "-D", data, "-l", path.join(home, "postgres.log"), "-o", `-p ${port} -c listen_addresses=127.0.0.1`], {
      detached: true,
      stdio: "ignore",
      windowsHide: true,
    }).unref();
  }

  const connect = async (database) => {
    const client = new pg.Client({ host: "127.0.0.1", port, user: name, password, database });
    await client.connect();
    return client;
  };
  let client;
  for (let attempt = 0; !client; attempt++) {
    try {
      client = await connect("postgres");
    } catch (error) {
      if (error.code === "28P01") stop(`The password in .env.local does not match the database at ${data}.\nRestore the old .env.local. If you do not need the local data, stop the database, delete that folder and run this again.`);
      if (attempt >= 60) stop(`The database did not start: ${error.message}\nSee ${path.join(home, "postgres.log")}`);
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  const { rowCount } = await client.query("select 1 from pg_database where datname = $1", [name]);
  if (!rowCount) await client.query(`create database ${name}`);
  await client.end();
}

const command = process.argv[2];
if (command === "up") await up();
else if (command === "stop") {
  const program = findPrograms();
  if (isRunning(program)) spawnSync(program("pg_ctl"), ["stop", "-D", data, "-m", "fast"], { stdio: "ignore" });
  console.info("The local database is stopped.");
} else stop("Usage: node scripts/local.mjs up | stop");
