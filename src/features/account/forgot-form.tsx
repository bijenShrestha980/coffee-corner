"use client";

import { type FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Notice, TextField } from "@/components/ui/field";
import { commonMessage, postAuth } from "./request";

export function ForgotForm() {
  const [state, setState] = useState<"ready" | "busy" | "sent">("ready");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setState("busy");
    setError(null);
    const result = await postAuth("/request-password-reset", { email });
    setState(result.ok ? "sent" : "ready");
    if (!result.ok) setError(result.status === 429 ? "Too many requests. Wait an hour, then try again." : commonMessage(result.status));
  }

  if (state === "sent") {
    return <Notice tone="success">If that address has a staff account, a link is on its way. It works for one hour.</Notice>;
  }
  return (
    <form method="post" onSubmit={submit} className="grid gap-6">
      {error && <Notice tone="danger">{error}</Notice>}
      <TextField label="Email" name="email" type="email" autoComplete="username" required />
      <div className="pt-2">
        <Button type="submit" disabled={state === "busy"}>
          {state === "busy" ? "Sending…" : "Send the link"}
        </Button>
      </div>
    </form>
  );
}
