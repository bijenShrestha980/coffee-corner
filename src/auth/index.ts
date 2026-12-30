import "server-only";

import { APIError, createAuthMiddleware } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { betterAuth } from "better-auth";
import { eq } from "drizzle-orm";
import { after } from "next/server";

import { db } from "@/db";
import * as schema from "@/db/schema";
import { passwordResetEmail, verifyEmailEmail } from "@/emails/account";
import { env } from "@/env";
import { logActivity } from "@/server/activity";
import { sendEmail } from "@/server/email";
import { getEmailBrand } from "@/server/email/brand";
import { clearRateLimit, consumeRateLimit } from "@/server/rate-limit";
import { isTooCommon, maxPasswordLength, minPasswordLength } from "./password-rules";

const day = 60 * 60 * 24;
const accountRule = { max: 10, windowSeconds: 15 * 60 };
const resetRule = { max: 3, windowSeconds: 60 * 60 };

const emailIn = (body: unknown) => {
  const email = (body as { email?: unknown } | undefined)?.email;
  return typeof email === "string" ? email.trim().toLowerCase() : null;
};

/** Better Auth limits by address. These limits are per account, which stops guessing spread over many addresses. */
async function limitByAccount(scope: string, email: string, rule: typeof accountRule) {
  const { allowed } = await consumeRateLimit(scope, email, rule);
  // The same answer whether or not the account exists.
  if (!allowed) throw new APIError("TOO_MANY_REQUESTS", { code: "TOO_MANY_REQUESTS", message: "Too many attempts. Please try again later." });
}

async function findUserId(email: string) {
  const [user] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, email));
  return user?.id ?? null;
}

export const auth = betterAuth({
  appName: "Coffee Corner",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  // Next.js picks another port when 3000 is busy.
  trustedOrigins: process.env.NODE_ENV === "development" ? ["http://localhost:*"] : [],
  telemetry: { enabled: false },
  database: drizzleAdapter(db, {
    provider: "pg",
    transaction: true,
    schema: { user: schema.users, session: schema.sessions, account: schema.accounts, verification: schema.verifications },
  }),

  emailAndPassword: {
    enabled: true,
    // Staff accounts are made by a Super Admin. See src/server/staff.ts.
    disableSignUp: true,
    requireEmailVerification: true,
    minPasswordLength,
    maxPasswordLength,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    async sendResetPassword({ user, token }) {
      const url = `${env.BETTER_AUTH_URL}/reset-password?token=${token}`;
      await sendEmail({ to: user.email, template: "password-reset", content: passwordResetEmail(await getEmailBrand(), { name: user.name, url }) });
    },
    async onPasswordReset({ user }) {
      // The link was sent to this address, so using it proves the address works.
      if (!user.emailVerified) await db.update(schema.users).set({ emailVerified: true }).where(eq(schema.users.id, user.id));
      await clearRateLimit("sign-in", user.email);
      await logActivity({ actorId: user.id, action: "auth.password_reset", entity: { type: "user", id: user.id } });
    },
  },
  emailVerification: {
    sendOnSignIn: true,
    expiresIn: 60 * 60,
    async sendVerificationEmail({ user, token }) {
      const url = `${env.BETTER_AUTH_URL}/api/auth/verify-email?${new URLSearchParams({ token, callbackURL: "/login?verified=1" })}`;
      await sendEmail({ to: user.email, template: "verify-email", content: verifyEmailEmail(await getEmailBrand(), { name: user.name, url }) });
    },
  },

  // Sessions are looked up in the database on every request, so removing one takes effect at once.
  session: { expiresIn: 7 * day, updateAge: day, cookieCache: { enabled: false } },
  verification: { storeIdentifier: "hashed" },
  advanced: {
    cookiePrefix: "coffee-corner",
    // Stated because Better Auth turns these checks off by itself when it detects a test run.
    disableOriginCheck: false,
    disableCSRFCheck: false,
    useSecureCookies: env.BETTER_AUTH_URL.startsWith("https://"),
    defaultCookieAttributes: { httpOnly: true, sameSite: "lax" },
    database: { generateId: "uuid" },
    ipAddress: { ipAddressHeaders: [env.CLIENT_IP_HEADER] },
    // Emails go out after the reply, so the reply takes equally long whether or not an account exists.
    backgroundTasks: {
      handler(task) {
        try {
          after(() => task);
        } catch {
          // Outside a Next.js request, such as in tests. The task is already running.
        }
      },
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 10 },
      "/request-password-reset": { window: 60, max: 5 },
      "/reset-password": { window: 60, max: 10 },
      "/change-password": { window: 60, max: 5 },
    },
    customStorage: {
      async consume(key, rule) {
        const { allowed, retryAfterSeconds } = await consumeRateLimit("auth", key, { max: rule.max, windowSeconds: rule.window });
        return { allowed, retryAfter: allowed ? null : retryAfterSeconds };
      },
    },
  },

  databaseHooks: {
    session: {
      create: {
        async before(session) {
          const [user] = await db.select({ disabledAt: schema.users.disabledAt }).from(schema.users).where(eq(schema.users.id, session.userId));
          if (!user || user.disabledAt) return false;
        },
        async after(session) {
          await logActivity({ actorId: session.userId, action: "auth.signed_in", entity: { type: "user", id: session.userId } });
        },
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (context) => {
      if (context.path === "/reset-password" || context.path === "/change-password") {
        const { newPassword } = (context.body ?? {}) as { newPassword?: unknown };
        if (typeof newPassword === "string" && newPassword.length >= minPasswordLength && isTooCommon(newPassword)) {
          throw new APIError("BAD_REQUEST", { code: "PASSWORD_TOO_COMMON", message: "This password is easy to guess." });
        }
      }
      const email = emailIn(context.body);
      if (!email) return;
      if (context.path === "/sign-in/email") await limitByAccount("sign-in", email, accountRule);
      if (context.path === "/request-password-reset") await limitByAccount("password-reset", email, resetRule);
    }),
    after: createAuthMiddleware(async (context) => {
      if (context.path === "/change-password" && !(context.context.returned instanceof APIError)) {
        const userId = context.context.session?.user.id;
        if (userId) await logActivity({ actorId: userId, action: "auth.password_changed", entity: { type: "user", id: userId } });
      }
      if (context.path !== "/sign-in/email") return;
      const email = emailIn(context.body);
      if (!email) return;
      if (!(context.context.returned instanceof APIError)) {
        await clearRateLimit("sign-in", email);
        return;
      }
      // The typed address is only recorded when it belongs to an account: people sometimes type a password there.
      const userId = await findUserId(email);
      await logActivity({ actorId: null, action: "auth.sign_in_failed", entity: userId ? { type: "user", id: userId } : undefined });
    }),
  },
});
