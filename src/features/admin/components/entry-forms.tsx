"use client";

import { type FormEvent, useState, useTransition } from "react";

import { AdminButton } from "@/components/ui/admin-button";
import { Dialog } from "@/components/ui/dialog";
import { Notice, SelectField, TextArea, TextField } from "@/components/ui/field";
import { addNoteAction, changeAppointmentStatusAction, rescheduleAppointmentAction, setInquiryStatusAction } from "@/features/admin/actions/visitors";
import { ReadyFields, useReady } from "@/features/admin/form/ready";
import { type AppointmentStatus, appointmentSteps, type InquiryStatus, inquiryStatusLabels } from "@/features/admin/labels";
import type { ActionResult } from "@/features/admin/result";

const offline = (): ActionResult<never> => ({ ok: false, message: "The site could not be reached. Nothing was saved.", errors: {} });

/** Runs an action and keeps its answer. */
function useAction<T>() {
  const [result, setResult] = useState<ActionResult<T> | null>(null);
  const [busy, start] = useTransition();
  const run = (work: () => Promise<ActionResult<T>>, onDone?: (data: T) => void) =>
    start(async () => {
      const answer = await work().catch(offline);
      setResult(answer);
      if (answer.ok) onDone?.(answer.data);
    });
  return { result, busy, run, failure: result && !result.ok ? result : null, reset: () => setResult(null) };
}

export function NoteForm({ kind, id }: { kind: "inquiry" | "appointment"; id: string }) {
  const [body, setBody] = useState("");
  const { busy, run, failure } = useAction();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    run(() => addNoteAction(kind, id, { body }));
  };
  return (
    <form onSubmit={submit} noValidate className="mt-4">
      <ReadyFields>
        <TextArea label="New note" name="body" rows={3} required maxLength={4000} value={body} onChange={(event) => setBody(event.target.value)} error={failure ? (failure.errors.body ?? failure.message) : undefined} />
        <AdminButton type="submit" disabled={busy} className="mt-3">
          {busy ? "Saving…" : "Add note"}
        </AdminButton>
      </ReadyFields>
    </form>
  );
}

export function InquiryStatusForm({ id, status }: { id: string; status: InquiryStatus }) {
  const { busy, run, failure } = useAction();
  const ready = useReady();
  return (
    <SelectField label="Status" name="status" required value={status} disabled={busy || !ready} error={failure?.message} onChange={(event) => run(() => setInquiryStatusAction(id, event.target.value))}>
      {Object.entries(inquiryStatusLabels).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </SelectField>
  );
}

const steps = {
  confirmed: { label: "Approve", title: "Approve this appointment?", look: "primary" },
  rejected: { label: "Reject", title: "Reject this request?", look: "danger" },
  cancelled: { label: "Cancel appointment", title: "Cancel this appointment?", look: "danger" },
  completed: { label: "Mark as completed", title: "Mark as completed?", look: "primary" },
} as const;

type AppointmentToolsProps = {
  id: string;
  status: AppointmentStatus;
  /** Whether it has started, seen from the server's clock. */
  started: boolean;
  /** Free times of the same length, grouped by day. */
  openTimes: { day: string; slots: { value: string; label: string }[] }[];
};

/** Approve, reject, move, cancel and complete. Each step says whether the visitor gets an email. */
export function AppointmentTools({ id, status, started, openTimes }: AppointmentToolsProps) {
  const [open, setOpen] = useState<keyof typeof steps | "move" | null>(null);
  const [message, setMessage] = useState("");
  const { busy, run, result, failure, reset } = useAction<{ emailed: boolean }>();
  const close = () => {
    setOpen(null);
    setMessage("");
  };
  const show = (next: typeof open) => {
    reset();
    setOpen(next);
  };

  const isUndo = (step: keyof typeof steps) => step === "confirmed" && status !== "pending";
  const emails = open !== null && open !== "completed" && status !== "completed" && !started;
  const available = appointmentSteps[status].filter((step) => step !== "completed" || started);

  return (
    <div>
      {result?.ok && (
        <div className="mb-4">
          <Notice tone="success">{result.data.emailed ? "Saved. The visitor is being told by email." : "Saved."}</Notice>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {available.map((step) => (
          <AdminButton key={step} look={isUndo(step) ? "plain" : steps[step].look} onClick={() => show(step)}>
            {isUndo(step) ? "Confirm after all" : steps[step].label}
          </AdminButton>
        ))}
        {status !== "completed" && <AdminButton onClick={() => show("move")}>Change the time</AdminButton>}
      </div>

      {open === "move" && (
        <Dialog title="Change the time" onClose={close}>
          <MoveForm openTimes={openTimes} busy={busy} failure={failure} message={message} setMessage={setMessage} onSubmit={(startsAt) => run(() => rescheduleAppointmentAction(id, { startsAt, message }), close)} />
        </Dialog>
      )}
      {open && open !== "move" && (
        <Dialog title={isUndo(open) ? "Confirm this appointment after all?" : steps[open].title} onClose={close}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              run(() => changeAppointmentStatusAction(id, { status: open, message }), close);
            }}
            className="grid gap-6"
          >
            {failure && <Notice tone="danger">{failure.message}</Notice>}
            {emails ? <VisitorMessage value={message} onChange={setMessage} error={failure?.errors.message} /> : <p>The visitor gets no email about this.</p>}
            <div>
              <AdminButton type="submit" look={steps[open].look} disabled={busy}>
                {busy ? "Saving…" : `${isUndo(open) ? "Confirm" : steps[open].label}${emails ? " and send email" : ""}`}
              </AdminButton>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}

function VisitorMessage({ value, onChange, error }: { value: string; onChange: (value: string) => void; error?: string }) {
  return <TextArea label="Message to the visitor" hint="Added to the email that tells them about this change." name="message" rows={4} maxLength={1000} value={value} onChange={(event) => onChange(event.target.value)} error={error} />;
}

const other = "other";

function MoveForm({ openTimes, busy, failure, message, setMessage, onSubmit }: Pick<AppointmentToolsProps, "openTimes"> & { busy: boolean; failure: { message: string; errors: Record<string, string> } | null; message: string; setMessage: (value: string) => void; onSubmit: (startsAt: string) => void }) {
  const [choice, setChoice] = useState(openTimes.length > 0 ? "" : other);
  const [custom, setCustom] = useState("");
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(choice === other ? custom : choice);
      }}
      className="grid gap-6"
    >
      {failure && <Notice tone="danger">{failure.message}</Notice>}
      {openTimes.length > 0 && (
        <SelectField label="New time" name="slot" required value={choice} onChange={(event) => setChoice(event.target.value)} error={choice === other ? undefined : failure?.errors.startsAt}>
          <option value="">Choose a time</option>
          {openTimes.map((group) => (
            <optgroup key={group.day} label={group.day}>
              {group.slots.map((slot) => (
                <option key={slot.value} value={slot.value}>
                  {group.day}, {slot.label}
                </option>
              ))}
            </optgroup>
          ))}
          <option value={other}>Another time…</option>
        </SelectField>
      )}
      {choice === other && <TextField label="Day and time" hint="Nepal time. It may be outside the bookable hours." type="datetime-local" name="startsAt" required value={custom} onChange={(event) => setCustom(event.target.value)} error={failure?.errors.startsAt} />}
      <VisitorMessage value={message} onChange={setMessage} error={failure?.errors.message} />
      <div>
        <AdminButton type="submit" look="primary" disabled={busy}>
          {busy ? "Saving…" : "Change the time and send email"}
        </AdminButton>
      </div>
    </form>
  );
}
