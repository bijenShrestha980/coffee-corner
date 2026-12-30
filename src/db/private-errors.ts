import "server-only";

import { PgPreparedQuery } from "drizzle-orm/pg-core";

type Runner = { queryWithCache: (query: string, values: unknown[], run: () => Promise<unknown>) => Promise<unknown>; keepsValuesPrivate?: true };

/**
 * Drizzle writes the values of a failed query into the error, and PostgreSQL repeats some of them in `detail`.
 * Both would end up in the hosting log: visitors' names and messages, staff addresses, session tokens. This
 * removes them from every error. The query, error code and constraint stay, which is what fixing a problem needs.
 */
export function keepQueryValuesPrivate() {
  // Drizzle has no setting for this. tests/integration/security.test.ts fails if an update changes how it works.
  const runner = PgPreparedQuery.prototype as unknown as Runner;
  if (runner.keepsValuesPrivate) return;
  runner.keepsValuesPrivate = true;
  const original = runner.queryWithCache;
  runner.queryWithCache = async function (query, values, run) {
    try {
      return await original.call(this, query, values, run);
    } catch (error) {
      removeValues(error, query);
      throw error;
    }
  };
}

function removeValues(error: unknown, query: string) {
  if (!(error instanceof Error)) return;
  const frames = error.stack?.match(/\n\s+at [\s\S]*$/)?.[0] ?? "";
  error.message = `Failed query: ${query}`;
  error.stack = `${error.name}: ${error.message}${frames}`;
  delete (error as { params?: unknown }).params;
  const { cause } = error;
  if (cause instanceof Error) for (const key of ["detail", "where", "internalQuery"]) delete (cause as unknown as Record<string, unknown>)[key];
}
