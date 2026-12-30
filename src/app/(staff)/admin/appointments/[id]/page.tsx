import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { requireStaffPage } from "@/auth/staff";
import { AppointmentTools } from "@/features/admin/components/entry-forms";
import { ArchiveTools, Emails, History, Notes } from "@/features/admin/components/entry-parts";
import { MarkRead } from "@/features/admin/components/mark-read";
import { AdminHead, AppointmentBadge, Badge, cellLink, DetailList } from "@/features/admin/components/page-parts";
import { contactMethodLabels } from "@/features/admin/labels";
import { formatDateTime } from "@/lib/dates";
import { getAppointment, listOpenTimes } from "@/server/admin/appointments";

export const metadata: Metadata = { title: "Appointment" };

export default async function AppointmentPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffPage("appointments.manage");
  const { success, data: id } = z.uuid().safeParse((await params).id);
  const appointment = success ? await getAppointment(id) : null;
  if (!appointment) notFound();
  const archived = appointment.deletedAt !== null;
  const minutes = Math.round((appointment.endsAt.getTime() - appointment.startsAt.getTime()) / 60_000);
  return (
    <>
      <MarkRead href={`/admin/appointments/${appointment.id}`} />
      <AdminHead title={appointment.name} crumbs={[{ label: "Appointments", href: "/admin/appointments" }]}>
        <ArchiveTools kind="appointment" id={appointment.id} archived={archived} noun="appointment" list="/admin/appointments?view=archived" />
      </AdminHead>
      <div className="grid items-start gap-12 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="grid min-w-0 gap-10">
          <div className="bg-caramel-100 p-5 sm:p-6">
            <p className="text-xl font-semibold tracking-[-0.02em]">{appointment.when}</p>
            <p className="mt-1 mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
              {appointment.type.name}, {minutes} minutes
              {archived ? <Badge>Archived</Badge> : <AppointmentBadge status={appointment.status} />}
            </p>
            {!archived && <AppointmentTools id={appointment.id} status={appointment.status} started={appointment.started} openTimes={await listOpenTimes(minutes)} />}
          </div>
          <DetailList
            items={[
              { label: "Email", value: <a href={`mailto:${encodeURIComponent(appointment.email)}`} className={cellLink}>{appointment.email}</a> },
              { label: "Phone", value: appointment.phone && <a href={`tel:${appointment.phone.replace(/[^+\d]/g, "")}`} className={cellLink}>{appointment.phone}</a> },
              { label: "Contact by", value: contactMethodLabels[appointment.contactMethod] },
              { label: "Message", value: appointment.message && <span className="whitespace-pre-line">{appointment.message}</span> },
              { label: "Privacy policy", value: `Accepted ${formatDateTime(appointment.consentedAt)}` },
            ]}
          />
          <Notes kind="appointment" id={appointment.id} notes={appointment.notes} />
        </div>
        <div className="grid min-w-0 gap-10">
          <Emails kind="appointment" id={appointment.id} emails={appointment.emails} />
          <History entries={appointment.history} receivedAt={appointment.createdAt} />
        </div>
      </div>
    </>
  );
}
