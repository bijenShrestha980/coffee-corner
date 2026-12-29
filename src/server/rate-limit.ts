import "server-only";

import { createHmac } from "node:crypto";

import { eq, lt, sql } from "drizzle-orm";

import { db } from "@/db";
import { rateLimits } from "@/db/schema";
import { env } from "@/env";
import { AppError } from "./errors";

export type RateLimitRule = { max: number; windowSeconds: number };

/** Hashed so that the table never holds an email or IP address. */
function hashKey(scope: string, subject: string) {
  return createHmac("sha256", env.BETTER_AUTH_SECRET).update(`rate-limit:${scope}:${subject.toLowerCase()}`).digest("hex");
}

/**
 * Counts one request and says whether it is allowed. It is a single statement, so simultaneous requests
 * cannot slip past the limit together.
 */
export async function consumeRateLimit(scope: string, subject: string, rule: RateLimitRule) {
  const resetsAt = sql`now() + make_interval(secs => ${rule.windowSeconds})`;
  const [row] = await db
    .insert(rateLimits)
    .values({ key: hashKey(scope, subject), count: 1, resetsAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.resetsAt} <= now() then 1 else ${rateLimits.count} + 1 end`,
        resetsAt: sql`case when ${rateLimits.resetsAt} <= now() then ${resetsAt} else ${rateLimits.resetsAt} end`,
      },
    })
    .returning({ count: rateLimits.count, retryAfter: sql<number>`ceil(extract(epoch from ${rateLimits.resetsAt} - now()))::int` });
  if (!row) throw new Error("The rate limit counter returned no row");

  // Occasional tidying, so no scheduled job is needed.
  if (Math.random() < 0.01) await db.delete(rateLimits).where(lt(rateLimits.resetsAt, sql`now() - interval '1 day'`));

  const allowed = row.count <= rule.max;
  return { allowed, retryAfterSeconds: allowed ? 0 : Math.max(1, row.retryAfter) };
}

export async function enforceRateLimit(scope: string, subject: string, rule: RateLimitRule) {
  const { allowed, retryAfterSeconds } = await consumeRateLimit(scope, subject, rule);
  if (!allowed) throw new AppError("rate_limited", "Too many attempts. Please wait a little and try again.", retryAfterSeconds);
}

export async function clearRateLimit(scope: string, subject: string) {
  await db.delete(rateLimits).where(eq(rateLimits.key, hashKey(scope, subject)));
}
