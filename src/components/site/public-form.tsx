"use client";

import Link from "next/link";
import Script from "next/script";
import { type ReactNode, useActionState, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox, Notice } from "@/components/ui/field";
import { type FormState, idle } from "@/features/form-state";

type PublicFormProps = {
  action: (previous: FormState, form: FormData) => Promise<FormState>;
  submitLabel: string;
  busyLabel: string;
  /** Public Turnstile key, or null when it is not set up. */
  turnstileKey: string | null;
  /** Shown instead of the form once it is sent. */
  done: ReactNode;
  /** `value` is what the visitor typed before an error, `error` what is wrong with a field. */
  children: (field: { value: (name: string) => string | undefined; error: (name: string) => string | undefined }) => ReactNode;
};

/** The shared parts of the enquiry and booking forms. It also works before the page's script has loaded. */
export function PublicForm({ action, submitLabel, busyLabel, turnstileKey, done, children }: PublicFormProps) {
  const [state, submit, busy] = useActionState(action, idle);
  const notice = useRef<HTMLParagraphElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const attempt = state.status === "error" ? state.attempt : 0;

  useEffect(() => {
    if (attempt > 0) notice.current?.focus();
  }, [attempt]);
  useEffect(() => {
    if (state.status === "done") result.current?.focus();
  }, [state.status]);

  if (state.status === "done") {
    return (
      <div ref={result} tabIndex={-1} role="status" className="outline-none">
        {done}
      </div>
    );
  }

  const failed = state.status === "error" ? state : null;
  return (
    // A new key after each failed attempt makes the fields start from the values that were typed.
    <form key={attempt} action={submit} className="grid gap-7">
      {failed && (
        <Notice ref={notice} tabIndex={-1} tone="danger">
          {failed.message}
        </Notice>
      )}
      {children({ value: (name) => failed?.values[name], error: (name) => failed?.errors[name] })}
      {/* People never see this field. Robots tend to fill it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label>
          Leave this empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <Checkbox name="consent" required defaultChecked={failed?.values.consent === "on"} error={failed?.errors.consent}>
        I have read the{" "}
        <Link href="/privacy" target="_blank" className="underline underline-offset-4 hover:decoration-2">
          privacy policy
        </Link>{" "}
        and agree that Coffee Corner may use my details to reply.
      </Checkbox>
      {turnstileKey && <Turnstile siteKey={turnstileKey} />}
      <div>
        <Button type="submit" disabled={busy}>
          {busy ? busyLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}

type TurnstileApi = { render: (element: HTMLElement, options: { sitekey: string; theme: "light" }) => string; remove: (id: string) => void };

function Turnstile({ siteKey }: { siteKey: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const api = (window as typeof window & { turnstile?: TurnstileApi }).turnstile;
    if (!ready || !api || !box.current) return;
    const id = api.render(box.current, { sitekey: siteKey, theme: "light" });
    return () => api.remove(id);
  }, [ready, siteKey]);
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={() => setReady(true)} />
      <div ref={box} className="min-h-[65px]" />
    </>
  );
}
