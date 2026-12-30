/** The checks behind `pnpm live:check`. Each one uses the same code as the website, so a pass means the website can do it too. */
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

import type { Pool } from "pg";

import type { env as siteEnv } from "../src/env";
import type { EmailProvider } from "../src/server/email/provider";
import type { PushProvider } from "../src/server/push";
import type { StorageProvider } from "../src/server/storage/provider";

export type Result = { status: "ok" | "problem" | "skipped"; detail: string };
type Env = typeof siteEnv;

const ok = (detail: string): Result => ({ status: "ok", detail });
const problem = (detail: string): Result => ({ status: "problem", detail });
const skipped = (detail: string): Result => ({ status: "skipped", detail });
const wait = () => AbortSignal.timeout(20_000);

/** Turns anything a check throws into a problem, so that one broken service does not hide the others. */
export async function run(check: () => Result | Promise<Result>): Promise<Result> {
  try {
    return await check();
  } catch (error) {
    if (!(error instanceof Error)) return problem(String(error));
    const cause = error.cause instanceof Error ? ` (${error.cause.message})` : "";
    return problem(`${error.message}${cause}`);
  }
}

export function checkSettings(env: Env): Result {
  const site = new URL(env.BETTER_AUTH_URL);
  if (site.protocol !== "https:") return problem("BETTER_AUTH_URL must start with https:// on the live site.");
  if (site.pathname !== "/") return problem("BETTER_AUTH_URL must not have a path, only the address of the site.");
  if (env.LOCAL_SERVICES) return problem("LOCAL_SERVICES must be left out on the live site.");
  const unfinished = (["DATABASE_URL", "BETTER_AUTH_URL", "EMAIL_FROM", "R2_ENDPOINT", "MEDIA_URL"] as const).filter((name) => /example\.com|ACCOUNT_ID|@host\//.test(env[name] ?? ""));
  if (unfinished.length > 0) return problem(`Still the example value: ${unfinished.join(", ")}.`);
  return ok(`The site address is ${env.BETTER_AUTH_URL}`);
}

export async function checkDatabase(pool: Pick<Pool, "query">): Promise<Result> {
  const { entries } = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8")) as { entries: { when: number }[] };
  const { rows: found } = await pool.query("select to_regclass('drizzle.__drizzle_migrations') is not null as ready");
  if (!found[0].ready) return problem("Connected, but the database is empty. The first deploy sets it up.");
  const { rows: applied } = await pool.query("select created_at::text as at from drizzle.__drizzle_migrations");
  const missing = entries.filter(({ when }) => !applied.some(({ at }) => at === String(when)));
  if (missing.length > 0) return problem(`${missing.length} of ${entries.length} migrations are not applied yet. The next deploy applies them.`);
  const { rows: admins } = await pool.query(
    `select count(*)::int as total, count(a.id)::int as ready
     from users u join user_roles r on r.user_id = u.id and r.role_key = 'super_admin'
     left join accounts a on a.user_id = u.id and a.password is not null
     where u.disabled_at is null`,
  );
  if (admins[0].total === 0) return problem("Up to date, but there is no Super Admin yet. Run `pnpm live:admin`.");
  if (admins[0].ready === 0) return problem("Up to date, but no Super Admin has set a password yet. Open the link from the invitation.");
  return ok(`Up to date, with ${admins[0].ready} Super Admin${admins[0].ready === 1 ? "" : "s"}`);
}

/** Uploads as a browser would, reads the file back both ways, then deletes it. */
export async function checkStorage(storage: StorageProvider | null, siteUrl: string): Promise<Result> {
  if (!storage) return problem("Not set up. Staff cannot upload images until the R2 settings are filled in.");
  const text = `Coffee Corner check ${randomUUID()}`;
  const body = Buffer.from(text);
  const uploadKey = `pending/check-${randomUUID()}.txt`;
  const publicKey = `media/check-${randomUUID()}.txt`;
  try {
    const target = await storage.createUpload({ key: uploadKey, contentType: "text/plain", sizeBytes: body.byteLength });
    const upload = await fetch(target.url, { method: target.method, headers: target.headers, body, signal: wait() });
    if (!upload.ok) return problem(`The bucket refused an upload (${upload.status}). Check the bucket name, the endpoint and that the key may read and write.`);
    if ((await storage.read(uploadKey, 1000))?.toString() !== text) return problem("An uploaded file could not be read back.");

    const permission = await fetch(target.url, {
      method: "OPTIONS",
      headers: { Origin: siteUrl, "Access-Control-Request-Method": "PUT", "Access-Control-Request-Headers": "content-type" },
      signal: wait(),
    });
    const allowed = permission.headers.get("access-control-allow-origin");
    if (!permission.ok || (allowed !== siteUrl && allowed !== "*")) return problem(`Browsers may not upload from ${siteUrl} yet. Add the CORS policy from DEPLOYMENT.md to the bucket.`);

    await storage.write(publicKey, body, "text/plain");
    const shown = await fetch(storage.publicUrl(publicKey), { signal: wait() });
    if (!shown.ok || (await shown.text()) !== text) return problem(`Files are stored, but MEDIA_URL does not show them (${shown.status}). Check the bucket's custom domain.`);
    return ok("Upload, read, public address and browser permission all work");
  } finally {
    await Promise.allSettled([storage.remove(uploadKey), storage.remove(publicKey)]);
  }
}

/** Without an address, this uses Resend's own test inbox, which accepts everything. */
export async function checkEmail(provider: EmailProvider, ready: boolean, to = "delivered@resend.dev"): Promise<Result> {
  if (!ready) return problem("Not set up. Invitations, password resets and booking emails cannot be sent.");
  const text = "This is a test from the Coffee Corner website. Email is working.";
  await provider.send({ id: randomUUID(), to, subject: "Coffee Corner email test", text, html: `<p>${text}</p>` });
  return ok(`A test email was accepted for ${to}`);
}

/** Addressed to nobody: OneSignal checks the app and the key before it looks for people. */
export async function checkPush(provider: PushProvider | null): Promise<Result> {
  if (!provider) return skipped("Not set up (optional)");
  await provider.send({ id: randomUUID(), userIds: [randomUUID()], title: "Test", body: "Test", path: "/admin" });
  return ok("OneSignal accepted the app ID and key");
}

export async function checkTurnstile(env: Env): Promise<Result> {
  if (!env.TURNSTILE_SECRET_KEY) return skipped("Not set up (optional)");
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret: env.TURNSTILE_SECRET_KEY, response: "not-a-real-answer" }),
    signal: wait(),
  });
  const result = (await response.json()) as { "error-codes"?: string[] };
  const codes = result["error-codes"] ?? [];
  // The made-up answer must be the only thing Cloudflare objects to.
  if (codes.includes("invalid-input-response")) return ok("Cloudflare accepted the secret key");
  return problem(`Cloudflare did not accept the secret key (${codes.join(", ") || response.status}).`);
}

/** Looks at the published site from outside. */
export async function checkSite(env: Env): Promise<Result> {
  const site = env.BETTER_AUTH_URL;
  const visit = (path: string) => fetch(`${site}${path}`, { redirect: "manual", signal: wait() });
  const [home, admin, login, files] = await Promise.all([visit("/"), visit("/admin"), visit("/login"), visit("/api/local-storage/check")]);
  if (home.status !== 200) return problem(`The homepage answered ${home.status} instead of 200.`);
  if (!home.headers.has("strict-transport-security")) return problem("The homepage does not insist on HTTPS. Set BETTER_AUTH_URL to the https:// address and deploy again.");
  const location = admin.headers.get("location");
  if (admin.status !== 307 || !location || new URL(location, site).pathname !== "/login") return problem("A signed-out visitor to /admin was not sent to the sign-in page.");
  if (files.status !== 404) return problem("The development file store is reachable. Remove LOCAL_SERVICES and deploy again.");

  const origin = (url: string | undefined) => (url ? new URL(url).origin : "");
  const homePolicy = home.headers.get("content-security-policy") ?? "";
  const staffPolicy = login.headers.get("content-security-policy") ?? "";
  if (!homePolicy || !staffPolicy.includes("'nonce-")) return problem("The security policy headers are missing.");
  if (!homePolicy.includes(origin(env.MEDIA_URL)) || !staffPolicy.includes(origin(env.R2_ENDPOINT))) return problem("The site was built with other image settings. Deploy again so it picks up the current ones.");
  return ok("Homepage, sign-in protection and security headers are in place");
}
