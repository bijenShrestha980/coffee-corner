import "server-only";

import { type AnyColumn, ilike, or, type SQL } from "drizzle-orm";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Reads list filters from the address. Repeated or missing values become an empty string. */
export async function readQuery<K extends string>(params: SearchParams, keys: readonly K[]): Promise<Record<K, string>> {
  const values = await params;
  return Object.fromEntries(keys.map((key) => [key, typeof values[key] === "string" ? (values[key] as string).slice(0, 200).trim() : ""])) as Record<K, string>;
}

export const pageSize = 25;
export const readPage = (value: string) => Math.min(Math.max(1, Math.trunc(Number(value)) || 1), 10_000);

/** Any of these columns contains the text. The characters % and _ are searched for literally. */
export function contains(text: string, ...columns: (AnyColumn | SQL)[]) {
  if (!text) return undefined;
  const pattern = `%${text.replace(/[\\%_]/g, "\\$&")}%`;
  return or(...columns.map((column) => ilike(column, pattern)));
}

/** The value if it is one of the allowed ones, otherwise undefined. */
export const oneOf = <T extends string>(value: string, allowed: readonly T[]) => allowed.find((option) => option === value);
