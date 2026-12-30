"use client";

import { useEffect, useRef } from "react";

import { PublicForm } from "@/components/site/public-form";
import { SelectField, TextArea, TextField } from "@/components/ui/field";
import { sendInquiry } from "./actions";

type InquiryFormProps = { courses: { id: string; slug: string; title: string }[]; turnstileKey: string | null };

export function InquiryForm({ courses, turnstileKey }: InquiryFormProps) {
  const fields = useRef<HTMLDivElement>(null);

  // Arriving from a course page (?course=slug) selects that course. The page itself is built ahead of time, so this
  // happens here, and it leaves alone what a quick visitor has already filled in.
  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("course");
    const course = courses.find((option) => option.slug === slug);
    const select = fields.current?.querySelector<HTMLSelectElement>("[name=courseId]");
    const subject = fields.current?.querySelector<HTMLInputElement>("[name=subject]");
    if (!course || !select || !subject) return;
    if (!select.value) select.value = course.id;
    if (!subject.value) subject.value = `Question about ${course.title}`;
  }, [courses]);

  return (
    <PublicForm
      action={sendInquiry}
      submitLabel="Send enquiry"
      busyLabel="Sending…"
      turnstileKey={turnstileKey}
      done={
        <>
          <h3 className="text-title">Thank you, we have your enquiry</h3>
          <p className="mt-3 max-w-[46ch]">We will reply by email. A confirmation is on its way to you; if it is not there in a few minutes, check your spam folder.</p>
        </>
      }
    >
      {({ value, error }) => (
        <div ref={fields} className="contents">
          <TextField label="Full name" name="name" autoComplete="name" required maxLength={100} defaultValue={value("name")} error={error("name")} />
          <div className="grid gap-7 sm:grid-cols-2">
            <TextField label="Email" name="email" type="email" autoComplete="email" required maxLength={200} defaultValue={value("email")} error={error("email")} />
            <TextField label="Phone" name="phone" type="tel" autoComplete="tel" maxLength={30} defaultValue={value("phone")} error={error("phone")} />
          </div>
          {courses.length > 0 && (
            <SelectField label="Course" name="courseId" defaultValue={value("courseId") ?? ""} error={error("courseId")}>
              <option value="">No particular course</option>
              {courses.map(({ id, title }) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </SelectField>
          )}
          <TextField label="Subject" name="subject" required maxLength={150} defaultValue={value("subject")} error={error("subject")} />
          <TextArea label="Message" name="message" required maxLength={4000} defaultValue={value("message")} error={error("message")} />
        </div>
      )}
    </PublicForm>
  );
}
