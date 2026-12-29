import "server-only";

import type { EmailProvider } from "./provider";

export function resendProvider(options: { apiKey: string; from: string }): EmailProvider {
  return {
    name: "resend",
    async send({ id, to, subject, html, text, replyTo }) {
      const request = () =>
        fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${options.apiKey}`, "Content-Type": "application/json", "Idempotency-Key": id },
          body: JSON.stringify({ from: options.from, to: [to], subject, html, text, reply_to: replyTo }),
          signal: AbortSignal.timeout(10_000),
        });

      let response = await request();
      if (response.status === 429 || response.status >= 500) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        response = await request();
      }
      const body = (await response.json().catch(() => null)) as { id?: string; message?: string } | null;
      if (!response.ok || !body?.id) throw new Error(`Resend answered ${response.status}: ${body?.message ?? "no details"}`);
      return { messageId: body.id };
    },
  };
}
