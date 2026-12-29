"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Notice, TextField } from "@/components/ui/field";
import { PasswordField } from "./password-field";
import { commonMessage, loadPage, postAuth } from "./request";

const messages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "That email and password do not match a staff account.",
  FAILED_TO_CREATE_SESSION: "This account cannot sign in. Ask a Super Admin for help.",
  EMAIL_NOT_VERIFIED: "Confirm your email first. We have just sent you a link.",
};

export function LoginForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    const result = await postAuth("/sign-in/email", { email: String(form.get("email")).trim(), password: form.get("password") });
    if (result.ok) {
      loadPage("/admin");
      return;
    }
    setError(messages[result.code] ?? commonMessage(result.status));
    setBusy(false);
  }

  return (
    // method="post" keeps the password out of the address bar if the page's script has not loaded.
    <form method="post" onSubmit={submit} className="grid gap-6">
      {error && <Notice tone="danger">{error}</Notice>}
      <TextField label="Email" name="email" type="email" autoComplete="username" required />
      <PasswordField label="Password" name="password" autoComplete="current-password" required />
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3 pt-2">
        <Button type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
        <Link href="/forgot-password" className="inline-flex min-h-12 items-center underline underline-offset-4 hover:decoration-2">
          Forgot password
        </Link>
      </div>
    </form>
  );
}
