"use client";

import { type FormEvent, useState } from "react";

import { maxPasswordLength, minPasswordLength } from "@/auth/password-rules";
import { AdminButton } from "@/components/ui/admin-button";
import { Notice } from "@/components/ui/field";
import { PasswordField } from "./password-field";
import { commonMessage, postAuth } from "./request";

const messages: Record<string, string> = {
  INVALID_PASSWORD: "The current password is not right.",
  PASSWORD_TOO_SHORT: `Use at least ${minPasswordLength} characters.`,
  PASSWORD_TOO_COMMON: "This password is easy to guess. Try a few unrelated words.",
  PASSWORD_TOO_LONG: `Use at most ${maxPasswordLength} characters.`,
};

/** Changing the password signs the person out on every other device. */
export function PasswordChangeForm() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    const reply = await postAuth("/change-password", { currentPassword: data.get("current"), newPassword: data.get("new"), revokeOtherSessions: true });
    setBusy(false);
    if (reply.ok) form.reset();
    setResult(reply.ok ? { ok: true, text: "Your password is changed. Other devices are signed out." } : { ok: false, text: messages[reply.code] ?? commonMessage(reply.status) });
  }

  return (
    <form method="post" onSubmit={submit} className="grid max-w-md gap-5">
      <PasswordField label="Current password" name="current" autoComplete="current-password" required />
      <PasswordField label="New password" hint={`At least ${minPasswordLength} characters. A few unrelated words work well.`} name="new" autoComplete="new-password" minLength={minPasswordLength} maxLength={maxPasswordLength} required />
      {result && <Notice tone={result.ok ? "success" : "danger"}>{result.text}</Notice>}
      <div>
        <AdminButton type="submit" disabled={busy}>
          {busy ? "Saving…" : "Change password"}
        </AdminButton>
      </div>
    </form>
  );
}
