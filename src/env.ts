import "server-only";

import { z } from "zod";

const optional = z.string().min(1).optional();

// Netlify sets NETLIFY only while it builds the site. A running site can be recognised by SITE_ID.
const onNetlify = Boolean(process.env.NETLIFY || process.env.SITE_ID);

const schema = z
  .object({
    DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, "must start with postgresql://"),
    BETTER_AUTH_SECRET: z.string().min(32, "must be at least 32 characters"),
    /** The public address of the site, without a trailing slash. */
    BETTER_AUTH_URL: z.url().transform((url) => url.replace(/\/+$/, "")),
    /** Header that the hosting provider sets to the visitor's address and visitors cannot fake. */
    CLIENT_IP_HEADER: z.string().default(onNetlify ? "x-nf-client-connection-ip" : "x-forwarded-for"),

    /** Writes email, push messages and uploads to LOCAL_DATA_DIR instead of using outside services. */
    LOCAL_SERVICES: z.stringbool().default(false),
    LOCAL_DATA_DIR: z.string().default(".local"),

    RESEND_API_KEY: optional,
    /** For example: Coffee Corner <hello@example.com> */
    EMAIL_FROM: optional,

    R2_ENDPOINT: z.url().optional(),
    R2_BUCKET: optional,
    R2_ACCESS_KEY_ID: optional,
    R2_SECRET_ACCESS_KEY: optional,
    /** Public address of the bucket, for example https://media.example.com */
    MEDIA_URL: z
      .url()
      .transform((url) => url.replace(/\/+$/, ""))
      .optional(),

    TURNSTILE_SITE_KEY: optional,
    TURNSTILE_SECRET_KEY: optional,

    ONESIGNAL_APP_ID: optional,
    ONESIGNAL_REST_API_KEY: optional,
  })
  .superRefine((env, context) => {
    const together = (names: (keyof typeof env)[]) => {
      const missing = names.filter((name) => !env[name]);
      if (missing.length > 0 && missing.length < names.length) {
        for (const name of missing) context.addIssue({ code: "custom", path: [name], message: `is needed together with ${names.filter((n) => n !== name).join(", ")}` });
      }
    };
    together(["RESEND_API_KEY", "EMAIL_FROM"]);
    together(["R2_ENDPOINT", "R2_BUCKET", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "MEDIA_URL"]);
    together(["TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY"]);
    together(["ONESIGNAL_APP_ID", "ONESIGNAL_REST_API_KEY"]);
    if (env.LOCAL_SERVICES && onNetlify) {
      context.addIssue({ code: "custom", path: ["LOCAL_SERVICES"], message: "must not be set on the live site" });
    }
  });

function readEnv() {
  // An empty line such as RESEND_API_KEY= means "not set".
  const values = Object.fromEntries(Object.entries(process.env).filter(([, value]) => value !== ""));
  const result = schema.safeParse(values);
  if (result.success) return result.data;
  // Names and reasons only: the values may be secret.
  const problems = result.error.issues.map((issue) => `  ${issue.path.join(".")}: ${issue.message}`).join("\n");
  throw new Error(`Environment variables need attention. See .env.example.\n${problems}`);
}

export const env = readEnv();
