"use client";

import { Plus, X } from "lucide-react";
import { type FormEvent, useState, useTransition } from "react";

import { AdminButton } from "@/components/ui/admin-button";
import { Notice, TextField } from "@/components/ui/field";
import { closeDatesAction, reopenDateAction, saveWeeklyHoursAction } from "@/features/admin/actions/visitors";
import { ReadyFields } from "@/features/admin/form/ready";
import type { ActionResult } from "@/features/admin/result";
import { ActionButton } from "./action-button";

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

type Hours = { weekday: number; startsAt: string; endsAt: string; capacity: number | null };
type Row = Hours & { key: string };

const offline: ActionResult<never> = { ok: false, message: "The site could not be reached. Nothing was saved.", errors: {} };
const box = "min-h-11 border border-espresso-500 bg-white px-2.5 aria-invalid:border-danger";

export function WeeklyHours({ hours }: { hours: Hours[] }) {
  const [rows, setRows] = useState<Row[]>(() => hours.map((row, i) => ({ ...row, key: `saved-${i}` })));
  const [result, setResult] = useState<ActionResult<unknown> | null>(null);
  const [busy, start] = useTransition();
  const errors = result && !result.ok ? result.errors : {};

  const change = (next: Row[]) => {
    setRows(next);
    setResult(null);
  };
  const update = (key: string, values: Partial<Hours>) => change(rows.map((row) => (row.key === key ? { ...row, ...values } : row)));
  const add = (weekday: number) => {
    const last = rows.filter((row) => row.weekday === weekday).at(-1);
    change([...rows, { key: crypto.randomUUID(), weekday, startsAt: last?.endsAt ?? "10:00", endsAt: last ? "" : "16:00", capacity: last?.capacity ?? 1 }]);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    start(async () => setResult(await saveWeeklyHoursAction(rows.map(({ weekday, startsAt, endsAt, capacity }) => ({ weekday, startsAt, endsAt, capacity }))).catch(() => offline)));
  };

  return (
    <form onSubmit={submit} noValidate>
      <ReadyFields>
        <ul className="border-t border-espresso-200">
          {days.map((day, weekday) => (
            <li key={day} className="grid gap-x-6 gap-y-2 border-b border-espresso-200 py-3 sm:grid-cols-[8rem_1fr]">
              <h3 className="font-medium sm:pt-2.5">{day}</h3>
              <div className="grid justify-items-start gap-2">
                {rows.map((row, i) => {
                  if (row.weekday !== weekday) return null;
                  const problem = errors[`${i}.startsAt`] ?? errors[`${i}.endsAt`] ?? errors[`${i}.capacity`];
                  return (
                    <div key={row.key}>
                      <div className="flex flex-wrap items-center gap-2">
                        <input type="time" aria-label={`${day}, from`} value={row.startsAt} onChange={(event) => update(row.key, { startsAt: event.target.value })} aria-invalid={errors[`${i}.startsAt`] ? true : undefined} className={box} />
                        <span>to</span>
                        <input type="time" aria-label={`${day}, until`} value={row.endsAt} onChange={(event) => update(row.key, { endsAt: event.target.value })} aria-invalid={errors[`${i}.endsAt`] ? true : undefined} className={box} />
                        <label className="flex items-center gap-2">
                          <input type="number" min={1} max={50} value={row.capacity ?? ""} onChange={(event) => update(row.key, { capacity: event.target.value === "" ? null : Number(event.target.value) })} aria-invalid={errors[`${i}.capacity`] ? true : undefined} className={`${box} w-18`} />
                          at the same time<span className="sr-only"> on {day}</span>
                        </label>
                        <button type="button" onClick={() => change(rows.filter((other) => other.key !== row.key))} title="Remove" className="grid size-11 cursor-pointer place-items-center hover:bg-caramel-100">
                          <X aria-hidden="true" className="size-4.5" />
                          <span className="sr-only">
                            Remove {day} from {row.startsAt}
                          </span>
                        </button>
                      </div>
                      {problem && <p className="mt-1 text-[0.9375rem] font-medium text-danger">{problem}</p>}
                    </div>
                  );
                })}
                <AdminButton look="quiet" onClick={() => add(weekday)} className="sm:-ml-2.5">
                  <Plus aria-hidden="true" />
                  Add hours<span className="sr-only"> on {day}</span>
                </AdminButton>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-5 grid justify-items-start gap-4">
          {result && <Notice tone={result.ok ? "success" : "danger"}>{result.ok ? "Hours saved." : result.message}</Notice>}
          <AdminButton type="submit" look="primary" disabled={busy}>
            {busy ? "Saving…" : "Save hours"}
          </AdminButton>
        </div>
      </ReadyFields>
    </form>
  );
}

const dayFormat = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const blank = { from: "", to: "", reason: "" };

export function ClosedDays({ blocked }: { blocked: { id: string; date: string; reason: string }[] }) {
  const [values, setValues] = useState(blank);
  const [result, setResult] = useState<ActionResult<{ booked: number }> | null>(null);
  const [busy, start] = useTransition();
  const errors = result && !result.ok ? result.errors : {};
  const field = (name: keyof typeof blank) => ({ name, value: values[name], error: errors[name], onChange: (event: { target: { value: string } }) => setValues({ ...values, [name]: event.target.value }) });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    start(async () => {
      const answer = await closeDatesAction(values).catch(() => offline);
      setResult(answer);
      if (answer.ok) setValues(blank);
    });
  };
  const booked = result?.ok ? result.data.booked : 0;

  return (
    <>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <ReadyFields>
          <div className="grid gap-4 sm:grid-cols-[11rem_11rem_1fr]">
            <TextField label="First day" type="date" required {...field("from")} />
            <TextField label="Last day" type="date" {...field("to")} />
            <TextField label="Reason" maxLength={120} {...field("reason")} />
          </div>
          {result && !result.ok && <Notice tone="danger">{result.message}</Notice>}
          {result?.ok && <Notice tone={booked > 0 ? "danger" : "success"}>{booked > 0 ? `Saved. ${booked} ${booked === 1 ? "appointment is" : "appointments are"} already booked on these days. Move or cancel ${booked === 1 ? "it" : "them"} yourself.` : "Saved."}</Notice>}
          <div>
            <AdminButton type="submit" disabled={busy}>
              {busy ? "Saving…" : "Close these days"}
            </AdminButton>
          </div>
        </ReadyFields>
      </form>
      {blocked.length > 0 && (
        <ul className="mt-6 border-t border-espresso-200">
          {blocked.map((day) => (
            <li key={day.id} className="flex flex-wrap items-center justify-between gap-x-4 border-b border-espresso-200 py-1.5">
              <p>
                {dayFormat.format(new Date(`${day.date}T00:00:00Z`))}
                {day.reason && <span className="text-espresso-700">, {day.reason}</span>}
              </p>
              <ActionButton look="quiet" action={() => reopenDateAction(day.id)}>
                Open again<span className="sr-only">: {day.date}</span>
              </ActionButton>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
