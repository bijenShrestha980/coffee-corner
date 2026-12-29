import "server-only";

import type { z } from "zod";

import { env } from "@/env";
import { AppError } from "./errors";

const maxJsonBytes = 100_000;

/** Runs an API route and turns errors into safe replies. Internal details go to the server log only. */
export async function respond(work: () => Promise<unknown>): Promise<Response> {
  try {
    return Response.json((await work()) ?? { ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof AppError) {
      const headers: Record<string, string> = error.retryAfterSeconds ? { "Retry-After": String(error.retryAfterSeconds) } : {};
      return Response.json({ error: error.message, code: error.code }, { status: error.status, headers });
    }
    console.error("API request failed:", error);
    return Response.json({ error: "Something went wrong. Please try again.", code: "failed" }, { status: 500 });
  }
}

/**
 * Refuses requests that another website makes with a staff member's cookies. SameSite cookies already stop
 * most of these; this covers the rest.
 */
export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const allowed = origin === new URL(env.BETTER_AUTH_URL).origin || (process.env.NODE_ENV === "development" && origin?.startsWith("http://localhost:"));
  if (!allowed) throw new AppError("forbidden", "This request did not come from the website.");
}

export async function readJson<S extends z.ZodType>(request: Request, schema: S): Promise<z.output<S>> {
  if (Number(request.headers.get("content-length") ?? 0) > maxJsonBytes) throw new AppError("too_large", "That is too much data.");
  const body: unknown = await request.json().catch(() => {
    throw new AppError("invalid", "The request could not be read.");
  });
  const result = schema.safeParse(body);
  if (!result.success) throw new AppError("invalid", result.error.issues[0]?.message ?? "Please check the form.");
  return result.data;
}
