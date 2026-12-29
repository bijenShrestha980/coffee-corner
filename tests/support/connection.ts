import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

import { Client } from "pg";

export const templateName = "coffee_corner_test_template";

/** The local database server. Refuses anything else, because tests create and drop databases. */
export function databaseUrl(name: string) {
  if (!process.env.LOCAL_DATABASE_URL) {
    if (existsSync(".env.local")) loadEnvFile(".env.local");
    process.env.LOCAL_DATABASE_URL = process.env.DATABASE_URL ?? "";
  }
  const url = new URL(process.env.LOCAL_DATABASE_URL);
  if (!["127.0.0.1", "localhost"].includes(url.hostname)) throw new Error("Tests only run against a database on this computer.");
  url.pathname = `/${name}`;
  return url.href;
}

export async function withServer<T>(work: (client: Client) => Promise<T>) {
  const client = new Client({ connectionString: databaseUrl("postgres") });
  await client.connect();
  try {
    return await work(client);
  } finally {
    await client.end();
  }
}
