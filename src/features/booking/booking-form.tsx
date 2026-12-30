"use client";

import { useState } from "react";

import { PublicForm } from "@/components/site/public-form";
import { FieldError, SelectField, TextArea, TextField } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import type { OpenDay } from "@/server/appointments";
import { bookAppointment } from "./actions";

export type BookableType = { id: string; name: string; description: string; durationMinutes: number; days: OpenDay[] };

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });
const dayAndMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const fullDay = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

const choice =
  "block cursor-pointer border border-espresso-500 transition-colors hover:border-espresso has-checked:border-espresso has-checked:bg-espresso has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-espresso";

/** Two weeks of open days fit on a phone. The rest open with a button. */
const firstDays = 12;

export function BookingForm({ types, autoConfirm, turnstileKey }: { types: BookableType[]; autoConfirm: boolean; turnstileKey: string | null }) {
  const [typeId, setTypeId] = useState(types[0]!.id);
  const [date, setDate] = useState<string | null>(null);
  const [startsAt, setStartsAt] = useState<string | null>(null);
  const [allDays, setAllDays] = useState(false);

  const type = types.find(({ id }) => id === typeId) ?? types[0]!;
  // The list can change after a failed attempt, so choices are looked up again each time.
  const day = type.days.find((option) => option.date === date) ?? type.days[0];
  const slot = day?.slots.find((option) => option.startsAt === startsAt);

  return (
    <PublicForm
      action={bookAppointment}
      submitLabel={autoConfirm ? "Book this time" : "Request this time"}
      busyLabel="Sending…"
      turnstileKey={turnstileKey}
      done={
        <>
          <h2 className="text-title">{autoConfirm ? "Your appointment is booked" : "We have your request"}</h2>
          <p className="mt-3 max-w-[46ch]">
            {autoConfirm
              ? "We have emailed you the details."
              : "We are holding the time for you. It is not confirmed yet: we will check it and email you."}{" "}
            If you see no email in a few minutes, check your spam folder.
          </p>
        </>
      }
    >
      {({ value, error }) => (
        <>
          {types.length > 1 ? (
            <fieldset>
              <legend className="mb-3 text-title font-semibold">What is it for?</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {types.map((option) => (
                  <label key={option.id} className={cn(choice, "p-5")}>
                    <input
                      type="radio"
                      name="typeId"
                      value={option.id}
                      checked={option.id === type.id}
                      onChange={() => {
                        setTypeId(option.id);
                        setStartsAt(null);
                      }}
                      className="sr-only"
                    />
                    <span className="block font-semibold">{option.name}</span>
                    <span className="mt-1 block text-[0.9375rem]">{option.description}</span>
                    <span className="mt-2 block text-[0.9375rem]">{option.durationMinutes} minutes</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <>
              <input type="hidden" name="typeId" value={type.id} />
              <div>
                <h2 className="text-title">{type.name}</h2>
                <p className="mt-1">
                  {type.description} {type.durationMinutes} minutes.
                </p>
              </div>
            </>
          )}

          {day ? (
            <>
              <div role="group" aria-labelledby="booking-day">
                <h2 id="booking-day" className="mb-3 text-title">
                  Choose a day
                </h2>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2">
                  {(allDays ? type.days : type.days.slice(0, firstDays)).map((option) => {
                    const moment = new Date(`${option.date}T00:00:00Z`);
                    return (
                      <button
                        key={option.date}
                        type="button"
                        aria-pressed={option.date === day.date}
                        aria-label={fullDay.format(moment)}
                        onClick={() => {
                          setDate(option.date);
                          setStartsAt(null);
                        }}
                        className="cursor-pointer border border-espresso-500 px-2 py-2.5 text-center leading-snug transition-colors hover:border-espresso aria-pressed:border-espresso aria-pressed:bg-espresso aria-pressed:text-white"
                      >
                        <span className="block text-sm">{weekday.format(moment)}</span>
                        <span className="block font-semibold">{dayAndMonth.format(moment)}</span>
                      </button>
                    );
                  })}
                </div>
                {!allDays && type.days.length > firstDays && (
                  <button type="button" onClick={() => setAllDays(true)} className="mt-2 min-h-11 cursor-pointer underline underline-offset-4 hover:decoration-2">
                    Show later days
                  </button>
                )}
              </div>
              <fieldset aria-describedby={error("startsAt") ? "booking-time-error" : undefined}>
                <legend className="text-title font-semibold">Choose a time</legend>
                <p className="mb-3">{fullDay.format(new Date(`${day.date}T00:00:00Z`))}, Nepal time</p>
                <div className="flex flex-wrap gap-2">
                  {day.slots.map((option) => (
                    <label key={option.startsAt} className={cn(choice, "grid min-h-12 min-w-26 place-items-center px-4 font-medium")}>
                      <input
                        type="radio"
                        name="startsAt"
                        value={option.startsAt}
                        required
                        checked={option.startsAt === slot?.startsAt}
                        onChange={() => setStartsAt(option.startsAt)}
                        className="sr-only"
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
                <FieldError id="booking-time-error">{error("startsAt")}</FieldError>
              </fieldset>
            </>
          ) : (
            <p>There are no open times for this appointment right now. Please choose another kind, or send us an enquiry.</p>
          )}

          <h2 className="-mb-2 pt-4 text-title">Your details</h2>
          <TextField label="Full name" name="name" autoComplete="name" required maxLength={100} defaultValue={value("name")} error={error("name")} />
          <div className="grid gap-7 sm:grid-cols-2">
            <TextField label="Email" name="email" type="email" autoComplete="email" required maxLength={200} defaultValue={value("email")} error={error("email")} />
            <TextField label="Phone" name="phone" type="tel" autoComplete="tel" maxLength={30} defaultValue={value("phone")} error={error("phone")} />
          </div>
          <SelectField label="How should we contact you?" name="contactMethod" required defaultValue={value("contactMethod") ?? "email"} error={error("contactMethod")}>
            <option value="email">Email</option>
            <option value="phone">Phone call</option>
            <option value="whatsapp">WhatsApp</option>
          </SelectField>
          <TextArea label="Anything we should know?" name="message" rows={4} maxLength={2000} defaultValue={value("message")} error={error("message")} />
        </>
      )}
    </PublicForm>
  );
}
