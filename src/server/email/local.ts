import "server-only";

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import type { EmailProvider } from "./provider";

/** For development: every email becomes a page you can open in a browser. */
export function localEmailProvider(directory: string): EmailProvider {
  return {
    name: "local",
    async send(email) {
      const folder = path.join(/*turbopackIgnore: true*/ directory, "emails");
      await mkdir(folder, { recursive: true });
      const name = `${new Date().toISOString().replace(/[:.]/g, "-")}-${email.id.slice(0, 8)}`;
      await writeFile(path.join(folder, `${name}.html`), email.html);
      await writeFile(path.join(folder, `${name}.json`), JSON.stringify({ to: email.to, subject: email.subject, replyTo: email.replyTo, text: email.text }, null, 2));
      console.info(`Email to ${email.to} saved: ${path.join(folder, `${name}.html`)}`);
      return { messageId: name };
    },
  };
}
