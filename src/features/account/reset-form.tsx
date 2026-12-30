"use client";

import { type FormEvent, useState } from "react";

import { maxPasswordLength, minPasswordLength } from "@/auth/password-rules";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/field";
import { PasswordField } from "./password-field";
import { commonMessage, loadPage, postAuth } from "./request";

const messages: Record<string, string> = {
  INVALID_TOKEN: "This link has expired or was already used. Ask for a new one on the “Forgot password” page.",
  PASSWORD_TOO_SHORT: `Use at least ${minPasswordLength} characters.`,
  PASSWORD_TOO_COMMON: "This password is easy to guess. Try a few unrelated words.",
  PASSWORD_TOO_LONG: `Use at most ${maxPasswordLength} characters.`,
};

export function ResetForm({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newPassword = new FormData(event.currentTarget).get("password");
    setBusy(true);
    setError(null);
    const result = await postAuth("/reset-password", { token, newPassword });
    if (result.ok) {
      loadPage("/login?reset=1");
      return;
    }
    setError(messages[result.code] ?? commonMessage(result.status));
    setBusy(false);
  }

  return (
    <form method="post" onSubmit={submit} className="grid gap-6">
      {error && <Notice tone="danger">{error}</Notice>}
      <PasswordField
        label="New password"
        hint={`At least ${minPasswordLength} characters. A few unrelated words work well.`}
        name="password"
        autoComplete="new-password"
        minLength={minPasswordLength}
        maxLength={maxPasswordLength}
        required
      />
      <div className="pt-2">
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save password"}
        </Button>
      </div>
    </form>
  );
}
