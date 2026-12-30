"use client";

import { useEffect, useState } from "react";

import { AdminButton } from "@/components/ui/admin-button";
import { Notice } from "@/components/ui/field";

/** The parts of the OneSignal web SDK (v16) used here. */
type OneSignalSdk = {
  init(options: { appId: string; serviceWorkerPath: string; serviceWorkerParam: { scope: string }; allowLocalhostAsSecureOrigin?: boolean }): Promise<void>;
  login(externalId: string): Promise<void>;
  Notifications: { isPushSupported(): boolean; permissionNative: NotificationPermission };
  User: { PushSubscription: { optedIn?: boolean; optIn(): Promise<void>; optOut(): Promise<void> } };
};

let sdk: Promise<OneSignalSdk> | null = null;

/** Loads OneSignal once, and only on the page that needs it. */
function loadSdk(appId: string) {
  sdk ??= new Promise<OneSignalSdk>((resolve, reject) => {
    const waiting = ((window as { OneSignalDeferred?: unknown }).OneSignalDeferred ??= []) as ((sdk: OneSignalSdk) => void)[];
    waiting.push((oneSignal) => {
      oneSignal
        .init({
          appId,
          // A narrow scope keeps the service worker away from the rest of the site.
          serviceWorkerPath: "push/OneSignalSDKWorker.js",
          serviceWorkerParam: { scope: "/push/" },
          allowLocalhostAsSecureOrigin: window.location.hostname === "localhost",
        })
        .then(() => resolve(oneSignal), reject);
    });
    const script = document.createElement("script");
    script.src = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js";
    script.onerror = () => reject(new Error("OneSignal could not be loaded"));
    document.head.append(script);
  });
  return sdk;
}

type State = "loading" | "failed" | "unsupported" | "blocked" | "on" | "off";

const read = ({ Notifications, User }: OneSignalSdk): State => {
  if (!Notifications.isPushSupported()) return "unsupported";
  if (Notifications.permissionNative === "denied") return "blocked";
  return User.PushSubscription.optedIn ? "on" : "off";
};

const messages: Partial<Record<State, string>> = {
  loading: "Checking this device…",
  failed: "The push service could not be reached. An ad blocker or a wrong OneSignal app ID can cause this. Reload the page to try again.",
  unsupported: "This browser cannot receive push notifications. On an iPhone, add the website to the Home Screen first and open it from there.",
  blocked: "Notifications from this website are blocked in the browser. Allow them in the browser’s site settings, then reload the page.",
};

/** Turns push notifications on or off for the device in use. */
export function PushSwitch({ appId, staffId }: { appId: string; staffId: string }) {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let current = true;
    loadSdk(appId).then(
      (oneSignal) => current && setState(read(oneSignal)),
      () => current && setState("failed"),
    );
    return () => {
      current = false;
    };
  }, [appId]);

  async function change(on: boolean) {
    setBusy(true);
    try {
      const oneSignal = await loadSdk(appId);
      if (on) {
        // Links this device to the staff account, which is how messages are addressed.
        await oneSignal.login(staffId);
        await oneSignal.User.PushSubscription.optIn();
      } else {
        await oneSignal.User.PushSubscription.optOut();
      }
      setState(read(oneSignal));
    } catch {
      setState("failed");
    }
    setBusy(false);
  }

  if (state !== "on" && state !== "off") return state === "loading" ? <p role="status">{messages.loading}</p> : <Notice tone="danger">{messages[state]}</Notice>;
  return (
    <div className="grid justify-items-start gap-4">
      <p role="status">{state === "on" ? "On for this device. It keeps receiving them after you sign out, until you turn them off here." : "Off for this device."}</p>
      <AdminButton disabled={busy} onClick={() => change(state === "off")}>
        {busy ? "One moment…" : state === "on" ? "Turn off" : "Turn on"}
      </AdminButton>
    </div>
  );
}
