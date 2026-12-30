/**
 * `pnpm live:check`: tries every outside service with the settings in .env.live. It leaves nothing behind except
 * one test email.
 *
 *   --email name@example.com   send the test email to a real inbox instead of Resend's test address
 *   --site                     also check the published website
 */
import { parseArgs } from "node:util";

import type { Result } from "./service-checks";

const { values } = parseArgs({ options: { email: { type: "string" }, site: { type: "boolean", default: false } } });

const { env } = await import("../src/env").catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
const [{ pool }, { storageProvider }, { emailProvider }, { pushProvider }, checks] = await Promise.all([
  import("../src/db"),
  import("../src/server/storage"),
  import("../src/server/email"),
  import("../src/server/push"),
  import("./service-checks"),
]);

const list: [string, () => Result | Promise<Result>][] = [
  ["Settings", () => checks.checkSettings(env)],
  ["Database", () => checks.checkDatabase(pool)],
  ["Images", () => checks.checkStorage(storageProvider, env.BETTER_AUTH_URL)],
  ["Email", () => checks.checkEmail(emailProvider, Boolean(env.RESEND_API_KEY), values.email)],
  ["Push", () => checks.checkPush(pushProvider)],
  ["Spam check", () => checks.checkTurnstile(env)],
];
if (values.site) list.push(["Website", () => checks.checkSite(env)]);

const results = await Promise.all(list.map(async ([name, check]) => ({ name, ...(await checks.run(check)) })));
await pool.end();

const marks = { ok: "OK      ", problem: "PROBLEM ", skipped: "skipped " };
for (const { name, status, detail } of results) console.info(`${marks[status]} ${name.padEnd(11)} ${detail}`);
const problems = results.filter(({ status }) => status === "problem").length;
console.info(problems === 0 ? "\nEverything that is set up works." : `\n${problems} to fix. "Troubleshooting" in DEPLOYMENT.md explains the usual causes.`);
process.exitCode = problems === 0 ? 0 : 1;
