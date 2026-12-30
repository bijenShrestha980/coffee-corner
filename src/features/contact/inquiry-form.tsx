"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { PublicForm } from "@/components/site/public-form";
import { SelectField, TextArea, TextField } from "@/components/ui/field";
import { sendInquiry } from "./actions";

type InquiryFormProps = { courses: { id: string; slug: string; title: string }[]; turnstileKey: string | null };

/** Arriving from a course page (?course=slug) selects that course. */
export function InquiryForm(props: InquiryFormProps) {
  return (
    <Suspense fallback={<InquiryFields {...props} />}>
      <WithCourse {...props} />
    </Suspense>
  );
}

function WithCourse(props: InquiryFormProps) {
  const slug = useSearchParams().get("course");
  const course = props.courses.find((option) => option.slug === slug);
  return <InquiryFields key={course?.id} {...props} course={course} />;
}

function InquiryFields({ courses, turnstileKey, course }: InquiryFormProps & { course?: { id: string; title: string } }) {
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
        <>
          <TextField label="Full name" name="name" autoComplete="name" required maxLength={100} defaultValue={value("name")} error={error("name")} />
          <div className="grid gap-7 sm:grid-cols-2">
            <TextField label="Email" name="email" type="email" autoComplete="email" required maxLength={200} defaultValue={value("email")} error={error("email")} />
            <TextField label="Phone" name="phone" type="tel" autoComplete="tel" maxLength={30} defaultValue={value("phone")} error={error("phone")} />
          </div>
          {courses.length > 0 && (
            <SelectField label="Course" name="courseId" defaultValue={value("courseId") ?? course?.id ?? ""} error={error("courseId")}>
              <option value="">No particular course</option>
              {courses.map(({ id, title }) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </SelectField>
          )}
          <TextField label="Subject" name="subject" required maxLength={150} defaultValue={value("subject") ?? (course ? `Question about ${course.title}` : undefined)} error={error("subject")} />
          <TextArea label="Message" name="message" required maxLength={4000} defaultValue={value("message")} error={error("message")} />
        </>
      )}
    </PublicForm>
  );
}
