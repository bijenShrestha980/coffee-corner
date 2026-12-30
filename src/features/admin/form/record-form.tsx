"use client";

import { type FormEvent, type ReactNode, useEffect, useRef, useState, useTransition } from "react";

import { AdminButton } from "@/components/ui/admin-button";
import { Notice } from "@/components/ui/field";
import type { ActionResult } from "@/features/admin/result";
import { cn } from "@/lib/cn";
import { ReadyFields } from "./ready";
import { FieldGrid } from "./field-input";
import { type Fields, finishValues, type Photos, startValues, type Values } from "./fields";

export type FormSection = { title: string; hint?: string; names: string[]; /** Placed beside the main column on wide screens. */ aside?: boolean };

type RecordFormProps<T> = {
  fields: Fields;
  /** Without sections all fields are shown in one column. */
  sections?: FormSection[];
  values: Values | null;
  photos?: Photos;
  save: (values: Values) => Promise<ActionResult<T>>;
  onSaved?: (data: T) => void;
  submitLabel?: string;
  savedMessage?: string;
  /** More buttons beside the save button. */
  children?: ReactNode;
};

/** Draws a form from its field list, sends plain values to a server action and shows what comes back. */
export function RecordForm<T>({ fields, sections, values: saved, photos = {}, save, onSaved, submitLabel = "Save", savedMessage = "Saved.", children }: RecordFormProps<T>) {
  const incoming = JSON.stringify(saved);
  const [basis, setBasis] = useState(incoming);
  const [values, setValues] = useState(() => startValues(fields, saved));
  const [dirty, setDirty] = useState(false);
  const [result, setResult] = useState<ActionResult<T> | null>(null);
  const [busy, startSaving] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const errors = result && !result.ok ? result.errors : {};

  // The server may have changed something while saving, such as the address made from the title.
  if (incoming !== basis && !dirty) {
    setBasis(incoming);
    setValues(startValues(fields, saved));
  }

  useUnsavedWarning(dirty);
  useEffect(() => {
    if (!result || result.ok) return;
    const target = form.current?.querySelector<HTMLElement>("[aria-invalid=true]") ?? form.current?.querySelector<HTMLElement>("[data-form-message]");
    target?.focus();
  }, [result]);

  const change = (next: Values) => {
    setValues(next);
    setDirty(true);
    if (result?.ok) setResult(null);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    startSaving(async () => {
      const answer = await save(finishValues(fields, values)).catch((): ActionResult<T> => ({ ok: false, message: "The site could not be reached. Nothing was saved.", errors: {} }));
      if (answer.ok) setDirty(false);
      setResult(answer);
      if (answer.ok) onSaved?.(answer.data);
    });
  };

  const grid = (names?: string[]) => <FieldGrid fields={fields} names={names} values={values} onChange={change} path="" errors={errors} photos={photos} />;
  const column = (list: FormSection[]) =>
    list.map((section) => (
      <section key={section.title} className="border-t border-espresso-200 pt-6 first:border-t-0 first:pt-0">
        <h2 className="text-lg">{section.title}</h2>
        {section.hint && <p className="mt-1 text-[0.9375rem] text-espresso-700">{section.hint}</p>}
        <div className="mt-5">{grid(section.names)}</div>
      </section>
    ));
  const aside = sections?.filter((section) => section.aside) ?? [];

  return (
    <form ref={form} onSubmit={submit} noValidate>
      <ReadyFields>
        {!sections && grid()}
        {sections && (
          <div className={cn("grid items-start gap-x-12 gap-y-8", aside.length > 0 && "xl:grid-cols-[minmax(0,1fr)_21rem]")}>
            <div className="grid min-w-0 gap-8">{column(sections.filter((section) => !section.aside))}</div>
            {aside.length > 0 && <div className="grid min-w-0 gap-8 bg-caramel-100 p-5 sm:p-6">{column(aside)}</div>}
          </div>
        )}
        <div className="sticky bottom-0 z-10 mt-8 border-t border-espresso-200 bg-white py-4">
          {result && (
            <div className="mb-4 outline-none" data-form-message tabIndex={-1}>
              <Notice tone={result.ok ? "success" : "danger"}>{result.ok ? savedMessage : result.message}</Notice>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <AdminButton type="submit" look="primary" disabled={busy}>
              {busy ? "Saving…" : submitLabel}
            </AdminButton>
            {children}
            {dirty && !busy && <p className="text-[0.9375rem] text-espresso-700">You have unsaved changes.</p>}
          </div>
        </div>
      </ReadyFields>
    </form>
  );
}

/** Asks before a closed tab or a clicked link throws away typed text. */
function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.("a[href]");
      if (!link || link.getAttribute("target") === "_blank" || event.ctrlKey || event.metaKey) return;
      if (!window.confirm("You have unsaved changes. Leave without saving?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);
}
