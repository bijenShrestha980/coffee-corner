/** What a form action answers. `values` puts back what the visitor typed when something needs fixing. */
export type FormState =
  | { status: "idle" }
  | { status: "done" }
  | { status: "error"; message: string; errors: Record<string, string>; values: Record<string, string>; attempt: number };

export const idle: FormState = { status: "idle" };
