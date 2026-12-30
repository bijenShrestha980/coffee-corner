import { connection } from "next/server";

import { EmptyState } from "@/components/site/empty-state";
import { PageHead } from "@/components/site/page-head";
import { ButtonLink } from "@/components/ui/button-link";
import { env } from "@/env";
import { BookingForm } from "@/features/booking/booking-form";
import { getOpenDays, listAppointmentTypes } from "@/server/appointments";
import { pageMetadata } from "@/server/content/metadata";
import { getSettings } from "@/server/settings";

export const generateMetadata = () => pageMetadata("book", { title: "Book an appointment", description: "Choose a time to visit Coffee Corner in Chabahil, Kathmandu, and ask about barista training." });

export default async function BookPage() {
  await connection(); // open times must be current
  const [types, { autoConfirm }] = await Promise.all([listAppointmentTypes(), getSettings("appointments")]);
  const bookable = await Promise.all(types.map(async (type) => ({ ...type, days: await getOpenDays(type.durationMinutes) })));
  const hasTimes = bookable.some(({ days }) => days.length > 0);

  return (
    <>
      <PageHead title="Book an appointment" lead="See the school, meet us and ask your questions before you decide." />
      {hasTimes ? (
        <section className="gutter section">
          <div className="max-w-3xl">
            <BookingForm types={bookable} autoConfirm={autoConfirm} turnstileKey={env.TURNSTILE_SITE_KEY ?? null} />
          </div>
        </section>
      ) : (
        <EmptyState title="There are no open times right now">
          <p>Send us an enquiry with the days that suit you, and we will arrange a time by email.</p>
          <ButtonLink tone="dark" href="/contact" className="mt-7">
            Send an enquiry
          </ButtonLink>
        </EmptyState>
      )}
    </>
  );
}
