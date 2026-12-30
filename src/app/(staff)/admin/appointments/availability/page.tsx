import type { Metadata } from "next";

import { requireStaffPage } from "@/auth/staff";
import { AdminLink } from "@/components/ui/admin-button";
import { ClosedDays, WeeklyHours } from "@/features/admin/components/availability-forms";
import { AdminHead } from "@/features/admin/components/page-parts";
import { RecordManager } from "@/features/admin/components/record-manager";
import { appointmentTypeFields } from "@/features/admin/form/sets";
import { getAvailability } from "@/server/admin/appointments";
import { listAppointmentTypesForStaff } from "@/server/admin/content";

export const metadata: Metadata = { title: "Availability" };

export default async function AvailabilityPage() {
  const staff = await requireStaffPage("appointments.manage");
  const [{ hours, blocked }, types] = await Promise.all([getAvailability(), listAppointmentTypesForStaff()]);
  return (
    <>
      <AdminHead title="Availability" crumbs={[{ label: "Appointments", href: "/admin/appointments" }]}>
        {staff.permissions.has("settings.manage") && <AdminLink href="/admin/settings/appointments">Booking rules</AdminLink>}
      </AdminHead>
      <div className="grid gap-14">
        <section>
          <h2 className="text-lg">Bookable hours</h2>
          <p className="mt-1 mb-5 max-w-[65ch] text-[0.9375rem] text-espresso-700">Visitors can choose times inside these hours, in Nepal time. A day without hours is closed. Appointments that are already booked do not change.</p>
          <WeeklyHours hours={hours} />
        </section>
        <section>
          <h2 className="text-lg">Holidays and closed days</h2>
          <p className="mt-1 mb-5 max-w-[65ch] text-[0.9375rem] text-espresso-700">Nobody can book on these days.</p>
          <ClosedDays blocked={blocked} />
        </section>
        <section>
          <h2 className="text-lg">Appointment types</h2>
          <p className="mt-1 mb-5 max-w-[65ch] text-[0.9375rem] text-espresso-700">What visitors can book. The length decides which times are offered.</p>
          <RecordManager
            kind="appointmentType"
            ordered
            fields={appointmentTypeFields}
            defaults={{ durationMinutes: 30, isActive: true }}
            empty="There are no types, so visitors cannot book."
            rows={types.map((type) => ({ id: type.id, title: type.name, detail: `${type.durationMinutes} minutes`, note: type.isActive ? undefined : "off", values: { name: type.name, description: type.description, durationMinutes: type.durationMinutes, isActive: type.isActive } }))}
          />
        </section>
      </div>
    </>
  );
}
