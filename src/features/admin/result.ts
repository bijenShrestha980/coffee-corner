/** What every admin action answers. `errors` maps a field path such as "curriculum.0.title" to what is wrong. */
export type ActionResult<T = unknown> = { ok: true; data: T } | { ok: false; message: string; errors: Record<string, string> };
