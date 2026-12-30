import type { Metadata } from "next";

import { requireStaffPage } from "@/auth/staff";
import { AdminHead } from "@/features/admin/components/page-parts";
import { RecordManager } from "@/features/admin/components/record-manager";
import { TestimonialTabs } from "@/features/admin/components/testimonial-tabs";
import { testimonialFields } from "@/features/admin/form/sets";
import { listCoursesForStaff, listTestimonialsForStaff } from "@/server/admin/content";

export const metadata: Metadata = { title: "Testimonials" };

export default async function TestimonialsPage() {
  await requireStaffPage("testimonials.manage");
  const [quotes, courses] = await Promise.all([listTestimonialsForStaff(), listCoursesForStaff({ q: "", status: "", category: "", view: "" })]);
  return (
    <>
      <AdminHead title="Testimonials" />
      <TestimonialTabs current="/admin/testimonials" />
      <RecordManager
        kind="testimonial"
        ordered
        fields={testimonialFields(courses.map(({ id, title }) => ({ value: id, label: title })))}
        photos={Object.fromEntries(quotes.flatMap(({ photoId, photo }) => (photoId && photo ? [[photoId, photo]] : [])))}
        empty="There are no testimonials yet. The homepage shows this section once there is one."
        rows={quotes.map((quote) => ({
          id: quote.id,
          title: quote.name,
          detail: quote.quote,
          photo: quote.photo,
          note: quote.isVisible ? undefined : "hidden",
          values: { name: quote.name, quote: quote.quote, courseId: quote.courseId, photoId: quote.photoId, isVisible: quote.isVisible },
        }))}
      />
    </>
  );
}
