import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";

import * as schema from "../../src/db/schema";
import { seedEssentials } from "../../src/db/seed";
import { databaseUrl, templateName, withServer } from "./connection";

const dropTestDatabases = () =>
  withServer(async (server) => {
    const { rows } = await server.query<{ datname: string }>("select datname from pg_database where datname like 'coffee\\_corner\\_test\\_%'");
    for (const { datname } of rows) await server.query(`drop database if exists "${datname}" with (force)`);
  });

/** Builds one migrated database. Every test file copies it. */
export default async function setup() {
  await dropTestDatabases();
  await withServer((server) => server.query(`create database ${templateName}`));
  const client = new Client({ connectionString: databaseUrl(templateName) });
  await client.connect();
  const db = drizzle(client, { schema, casing: "snake_case" });
  await migrate(db, { migrationsFolder: "drizzle" });
  await seedEssentials(db);
  await client.end();
  return dropTestDatabases;
}
