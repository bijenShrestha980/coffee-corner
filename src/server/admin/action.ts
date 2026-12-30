import "server-only";

import { z } from "zod";

import type { Permission } from "@/auth/permissions";
import { requirePermission, requireStaff, type Staff } from "@/auth/staff";
import type { ActionResult } from "@/features/admin/result";
import { AppError } from "@/server/errors";

/** Input that does not fit. The form shows each message beside its field. */
export class InvalidInput extends AppError {
  constructor(readonly errors: Record<string, string>) {
    super("invalid", "Please check the highlighted fields.");
  }
}

export function parseInput<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) errors[issue.path.join(".")] ??= issue.message;
  throw new InvalidInput(errors);
}

/** Ids come from the browser. Anything that is not an id is treated like a record that is gone. */
export function readId(value: unknown): string {
  const { success, data } = z.uuid().safeParse(value);
  if (!success) throw gone();
  return data;
}

export const gone = () => new AppError("not_found", "This no longer exists. Someone may have deleted it.");

/**
 * Every admin server action runs through here. The permission is checked before anything else happens, and only
 * messages written for staff reach the browser. `null` means any signed-in staff member.
 */
export async function staffAction<T>(permission: Permission | null, work: (staff: Staff) => Promise<T>): Promise<ActionResult<T>> {
  try {
    const staff = permission ? await requirePermission(permission) : await requireStaff();
    return { ok: true, data: await work(staff) };
  } catch (error) {
    if (error instanceof AppError) return { ok: false, message: error.message, errors: error instanceof InvalidInput ? error.errors : {} };
    console.error("Admin action failed:", error);
    return { ok: false, message: "Something went wrong and nothing was saved. Please try again.", errors: {} };
  }
}

/** PostgreSQL's error code, which Drizzle keeps in `cause`. */
export const databaseCode = (error: unknown) => (error as { cause?: { code?: string } } | null)?.cause?.code;
