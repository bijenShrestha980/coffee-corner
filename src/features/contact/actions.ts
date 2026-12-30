"use server";

import { after } from "next/server";

import type { FormState } from "@/features/form-state";
import { submitPublicForm } from "@/server/form-action";
import { announceInquiry, createInquiry, inquiryFields, inquirySchema } from "@/server/inquiries";

export async function sendInquiry(previous: FormState, form: FormData): Promise<FormState> {
  return submitPublicForm(form, previous, {
    name: "inquiry",
    fields: inquiryFields,
    schema: inquirySchema,
    async submit(input) {
      const { id } = await createInquiry(input);
      after(() => announceInquiry(id));
    },
  });
}
