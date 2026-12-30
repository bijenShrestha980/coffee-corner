import "server-only";

import { headers } from "next/headers";
import { z } from "zod";

import { env } from "@/env";
import { AppError } from "./errors";
import { enforceRateLimit } from "./rate-limit";

/** One line of text: line breaks and repeated spaces become single spaces. */
const oneLine = (max: number) =>
  z
    .string()
    .transform((value) => value.replace(/\s+/g, " ").trim())
    .pipe(z.string().max(max, `Use at most ${max} characters.`));

/** Fields that the enquiry and appointment forms share. */
export const visitorFields = {
  name: oneLine(100).pipe(z.string().min(1, "Enter your name.")),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter an email address like name@example.com.").max(200)),
  phone: oneLine(30)
    .pipe(z.string().regex(/^$|^\+?[\d\s().-]{6,}$/, "Enter a phone number using digits."))
    .transform((value) => value || null),
  consent: z.literal("on", "Please accept the privacy policy so that we can reply."),
};

export const message = (max: number) => z.string().trim().max(max, `Use at most ${max} characters.`);

/** Turns a submitted form into plain values, keeping what was typed so the form can show it again. */
export function readForm(form: FormData, names: readonly string[]) {
  return Object.fromEntries(names.map((name) => [name, String(form.get(name) ?? "").slice(0, 10_000)]));
}

export function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[String(issue.path[0])] ??= issue.message;
  return errors;
}

/**
 * Refuses automated submissions: a field people cannot see, a limit per address, and Turnstile when it is set up.
 * Throws an AppError with a message for the visitor.
 */
export async function assertHuman(form: FormData, formName: string) {
  if (form.get("website")) throw new AppError("invalid", "Your message could not be sent. Please try again.");
  const address = (await headers()).get(env.CLIENT_IP_HEADER)?.split(",")[0]?.trim() || "unknown";
  await enforceRateLimit(`form:${formName}`, address, { max: 5, windowSeconds: 600 });
  if (!env.TURNSTILE_SECRET_KEY) return;

  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret: env.TURNSTILE_SECRET_KEY, response: String(form.get("cf-turnstile-response") ?? ""), remoteip: address }),
    signal: AbortSignal.timeout(8_000),
  }).catch(() => null);
  const result = (await response?.json().catch(() => null)) as { success?: boolean } | null;
  if (!result?.success) throw new AppError("invalid", "We could not confirm that you are a person. Please try again.");
}
