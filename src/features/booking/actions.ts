"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";

import type { FormState } from "@/features/form-state";
import { announceAppointment, appointmentFields, appointmentSchema, requestAppointment } from "@/server/appointments";
import { submitPublicForm } from "@/server/form-action";

export async function bookAppointment(previous: FormState, form: FormData): Promise<FormState> {
  const state = await submitPublicForm(form, previous, {
    name: "appointment",
    fields: appointmentFields,
    schema: appointmentSchema,
    async submit(input) {
      const { id } = await requestAppointment(input);
      after(() => announceAppointment(id));
    },
  });
  // Shows the visitor an up-to-date list of times when theirs was taken.
  if (state.status === "error") revalidatePath("/book");
  return state;
}
