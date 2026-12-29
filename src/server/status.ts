import "server-only";

import { emailProvider } from "./email";
import { pushProvider } from "./push";
import { storageProvider } from "./storage";

export type ServiceStatus = { name: string; state: "connected" | "local" | "missing"; detail: string };

/** Which outside services are configured. It never reveals keys. */
export function getServiceStatus(): ServiceStatus[] {
  const describe = (name: string, provider: string | undefined, connected: string, local: string, missing: string): ServiceStatus => {
    if (!provider || provider === "none") return { name, state: "missing", detail: missing };
    return provider === "local" ? { name, state: "local", detail: local } : { name, state: "connected", detail: connected };
  };
  return [
    describe("Email", emailProvider.name, "Sent through Resend.", "Saved in .local/emails on this computer.", "No email can be sent until Resend is set up."),
    describe("Images", storageProvider?.name, "Stored in Cloudflare R2.", "Saved in .local/storage on this computer.", "Images cannot be uploaded until Cloudflare R2 is set up."),
    describe("Push notifications", pushProvider?.name, "Sent through OneSignal.", "Saved in .local/push on this computer.", "Optional. Set up OneSignal to turn them on."),
  ];
}
