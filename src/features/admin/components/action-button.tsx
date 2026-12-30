"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useState, useTransition } from "react";

import { AdminButton, type AdminButtonLook } from "@/components/ui/admin-button";
import { Dialog } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/field";
import type { ActionResult } from "@/features/admin/result";

type ActionButtonProps = {
  /** From a server component, pass a server action with its arguments bound. */
  action: () => Promise<ActionResult>;
  children: ReactNode;
  look?: AdminButtonLook;
  /** Asks first. Say what will happen, not only "are you sure". */
  confirm?: { title: string; body: string; label: string };
  /** Where to go afterwards. Otherwise the page refreshes in place. */
  goTo?: string;
  /** Said aloud and shown after success. */
  done?: string;
  title?: string;
  disabled?: boolean;
  className?: string;
};

/** One button that runs one server action. */
export function ActionButton({ action, children, look, confirm, goTo, done, title, disabled, className }: ActionButtonProps) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();

  const run = () =>
    start(async () => {
      const result = await action().catch((): ActionResult => ({ ok: false, message: "The site could not be reached. Please try again.", errors: {} }));
      if (!result.ok) return setMessage({ ok: false, text: result.message });
      setAsking(false);
      setMessage(done ? { ok: true, text: done } : null);
      if (goTo) router.push(goTo);
    });

  return (
    <>
      <AdminButton look={look} title={title} disabled={busy || disabled} className={className} onClick={() => (confirm ? (setMessage(null), setAsking(true)) : run())}>
        {children}
      </AdminButton>
      {message && !asking && (
        <p role={message.ok ? "status" : "alert"} className={message.ok ? "self-center text-[0.9375rem] font-medium text-success" : "basis-full text-[0.9375rem] font-medium text-danger"}>
          {message.text}
        </p>
      )}
      {asking && confirm && (
        <Dialog title={confirm.title} onClose={() => setAsking(false)}>
          <p>{confirm.body}</p>
          {message && (
            <div className="mt-5">
              <Notice tone="danger">{message.text}</Notice>
            </div>
          )}
          <div className="mt-7 flex flex-wrap gap-3">
            <AdminButton look={look === "danger" ? "danger" : "primary"} disabled={busy} onClick={run}>
              {busy ? "One moment…" : confirm.label}
            </AdminButton>
            <AdminButton onClick={() => setAsking(false)}>Keep it as it is</AdminButton>
          </div>
        </Dialog>
      )}
    </>
  );
}
