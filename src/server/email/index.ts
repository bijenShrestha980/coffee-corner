import "server-only";

import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { emailMessages } from "@/db/schema";
import type { EmailContent } from "@/emails/layout";
import { env } from "@/env";
import { localEmailProvider } from "./local";
import type { EmailProvider } from "./provider";
import { resendProvider } from "./resend";

const unavailable: EmailProvider = {
  name: "none",
  async send() {
    throw new Error("Email is not set up. Add RESEND_API_KEY and EMAIL_FROM.");
  },
};

export const emailProvider: EmailProvider =
  env.RESEND_API_KEY && env.EMAIL_FROM
    ? resendProvider({ apiKey: env.RESEND_API_KEY, from: env.EMAIL_FROM })
    : env.LOCAL_SERVICES
      ? localEmailProvider(env.LOCAL_DATA_DIR)
      : unavailable;

type Delivery = {
  to: string;
  /** Short name kept in the delivery record, such as "password-reset". */
  template: string;
  content: EmailContent;
  replyTo?: string;
  /** What the email is about, so staff can find and resend it. */
  entity?: { type: string; id: string };
};

/**
 * Records the delivery, then sends it. It never throws: a failed email must not undo the enquiry or booking
 * that caused it. Failures are kept in email_messages.
 */
export async function sendEmail(
  { to, template, content, replyTo, entity }: Delivery,
  provider: EmailProvider = emailProvider,
): Promise<{ ok: boolean; id: string }> {
  const id = randomUUID();
  try {
    await db.insert(emailMessages).values({
      id,
      template,
      recipient: to,
      subject: content.subject,
      provider: provider.name,
      entityType: entity?.type,
      entityId: entity?.id,
    });
    const { messageId } = await provider.send({ id, to, replyTo, ...content });
    await db.update(emailMessages).set({ status: "sent", providerMessageId: messageId }).where(eq(emailMessages.id, id));
    return { ok: true, id };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown error";
    console.error(`Email "${template}" (${id}) was not sent: ${reason}`);
    await db
      .update(emailMessages)
      .set({ status: "failed", error: reason.slice(0, 500) })
      .where(eq(emailMessages.id, id))
      .catch(() => {});
    return { ok: false, id };
  }
}
