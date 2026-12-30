import "server-only";

import type { z } from "zod";

import type { FormState } from "@/features/form-state";
import { AppError } from "./errors";
import { assertHuman, fieldErrors, readForm } from "./visitor";

type PublicForm<S extends z.ZodType> = { name: string; fields: readonly string[]; schema: S; submit: (input: z.output<S>) => Promise<void> };

/** The steps every public form takes: check the fields, check for robots, then do the work. */
export async function submitPublicForm<S extends z.ZodType>(form: FormData, previous: FormState, { name, fields, schema, submit }: PublicForm<S>): Promise<FormState> {
  const values = readForm(form, fields);
  const fail = (message: string, errors: Record<string, string> = {}): FormState => ({
    status: "error",
    message,
    errors,
    values,
    attempt: previous.status === "error" ? previous.attempt + 1 : 1,
  });

  const result = schema.safeParse(values);
  if (!result.success) return fail("Please check the highlighted fields.", fieldErrors(result.error));
  try {
    await assertHuman(form, name);
    await submit(result.data);
    return { status: "done" };
  } catch (error) {
    if (error instanceof AppError) return fail(error.message);
    console.error(`The ${name} form failed:`, error);
    return fail("Something went wrong and nothing was sent. Please try again.");
  }
}
