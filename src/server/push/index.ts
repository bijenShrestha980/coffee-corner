import "server-only";

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { env } from "@/env";

/**
 * Keep these messages free of personal details. They appear on lock screens, and OneSignal cannot prove that
 * a browser belongs to the staff member it claims to be. The details stay behind the sign-in at `path`.
 */
export type PushMessage = { id: string; userIds: string[]; title: string; body: string; path: string };

export interface PushProvider {
  readonly name: string;
  send(message: PushMessage): Promise<void>;
}

export function oneSignalProvider(options: { appId: string; apiKey: string; siteUrl: string }): PushProvider {
  return {
    name: "onesignal",
    async send({ id, userIds, title, body, path: target }) {
      const response = await fetch("https://api.onesignal.com/notifications", {
        method: "POST",
        headers: { Authorization: `Key ${options.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          app_id: options.appId,
          idempotency_key: id,
          target_channel: "push",
          include_aliases: { external_id: userIds },
          headings: { en: title },
          contents: { en: body },
          url: `${options.siteUrl}${target}`,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error(`OneSignal answered ${response.status}`);
    },
  };
}

function localPushProvider(directory: string): PushProvider {
  return {
    name: "local",
    async send(message) {
      const folder = path.join(/*turbopackIgnore: true*/ directory, "push");
      await mkdir(folder, { recursive: true });
      await writeFile(path.join(folder, `${message.id}.json`), JSON.stringify(message, null, 2));
    },
  };
}

/** Null when push is not set up. It is optional: staff still get email and a notice in the admin. */
export const pushProvider: PushProvider | null =
  env.ONESIGNAL_APP_ID && env.ONESIGNAL_REST_API_KEY
    ? oneSignalProvider({ appId: env.ONESIGNAL_APP_ID, apiKey: env.ONESIGNAL_REST_API_KEY, siteUrl: env.BETTER_AUTH_URL })
    : env.LOCAL_SERVICES
      ? localPushProvider(env.LOCAL_DATA_DIR)
      : null;
