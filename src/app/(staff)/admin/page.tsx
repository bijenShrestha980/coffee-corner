import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { requireStaffPage } from "@/auth/staff";
import { activityDetail, activityLabel } from "@/features/admin/activity-labels";
import { AdminHead, AppointmentBadge, cellLink, InquiryBadge } from "@/features/admin/components/page-parts";
import { formatDateTime } from "@/lib/dates";
import { getOverview } from "@/server/admin/overview";
import { getServiceStatus, type ServiceStatus } from "@/server/status";

export const metadata: Metadata = { title: "Overview" };

const states: Record<ServiceStatus["state"], string> = { connected: "Connected", local: "This computer only", missing: "Not set up" };

export default async function AdminPage() {
  const staff = await requireStaffPage();
  const { inquiries, appointments, blog, news, activity } = await getOverview(staff);
  const services = staff.permissions.has("system.manage") ? getServiceStatus() : null;
  const numbers = [
    inquiries && { label: "Enquiries to answer", value: inquiries.open, of: `${inquiries.total} in total`, href: "/admin/inquiries" },
    appointments && { label: "Appointments to approve", value: appointments.waiting, of: `${appointments.total} in total`, href: "/admin/appointments?status=pending" },
    appointments && { label: "Upcoming appointments", value: appointments.upcoming, of: "Including those waiting", href: "/admin/appointments" },
    blog !== null && { label: "Published blog posts", value: blog, href: "/admin/blog" },
    news !== null && { label: "Published news", value: news, href: "/admin/news" },
  ].filter((item) => item !== null && item !== false);

  return (
    <>
      <AdminHead title={`Welcome, ${staff.name}`} />
      {numbers.length > 0 && (
        <ul className="grid gap-px border border-espresso-200 bg-espresso-200 sm:grid-cols-2 xl:grid-cols-5">
          {numbers.map((item) => (
            <li key={item.label} className="bg-white last:odd:sm:col-span-2 last:odd:xl:col-span-1">
              <Link href={item.href} className="block h-full p-5 -outline-offset-3 hover:bg-caramel-100">
                <span className="block text-[2rem] leading-none font-semibold tracking-[-0.03em]">{item.value}</span>
                <span className="mt-2 block font-medium">{item.label}</span>
                {"of" in item && <span className="block text-sm text-espresso-700">{item.of}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-12 grid gap-x-12 gap-y-12 xl:grid-cols-2">
        {inquiries && (
          <Recent title="Recent enquiries" empty="No one has written yet." more={{ label: "All enquiries", href: "/admin/inquiries" }}>
            {inquiries.recent.map((item) => (
              <Item key={item.id} href={`/admin/inquiries/${item.id}`} title={item.subject} detail={`${item.name}, ${formatDateTime(item.createdAt)}`} badge={<InquiryBadge status={item.status} />} />
            ))}
          </Recent>
        )}
        {appointments && (
          <Recent title="Recent appointment requests" empty="No one has asked for an appointment yet." more={{ label: "All appointments", href: "/admin/appointments" }}>
            {appointments.recent.map((item) => (
              <Item key={item.id} href={`/admin/appointments/${item.id}`} title={`${item.name}, ${item.type}`} detail={formatDateTime(item.startsAt)} badge={<AppointmentBadge status={item.status} />} />
            ))}
          </Recent>
        )}
        {activity && (
          <Recent title="Recent activity" empty="Nothing has happened yet." more={{ label: "All activity", href: "/admin/activity" }}>
            {activity.map((entry) => (
              <li key={entry.id} className="border-b border-espresso-200 py-3">
                <p>
                  {activityLabel(entry.action)}
                  {activityDetail(entry) && <span className="text-espresso-700">: {activityDetail(entry)}</span>}
                </p>
                <p className="text-sm text-espresso-700">
                  {entry.actor ? `${entry.actor}, ` : ""}
                  {formatDateTime(entry.createdAt)}
                </p>
              </li>
            ))}
          </Recent>
        )}
        {services && (
          <section>
            <h2 className="text-lg">Connected services</h2>
            <dl className="mt-3 border-t border-espresso-200">
              {services.map((service) => (
                <div key={service.name} className="border-b border-espresso-200 py-3">
                  <dt className="flex justify-between gap-4 font-medium">
                    {service.name}
                    <span className="font-normal">{states[service.state]}</span>
                  </dt>
                  <dd className="text-[0.9375rem] text-espresso-700">{service.detail}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
    </>
  );
}

function Recent({ title, empty, more, children }: { title: string; empty: string; more: { label: string; href: string }; children: ReactNode[] }) {
  return (
    <section>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-lg">{title}</h2>
        {children.length > 0 && (
          <Link href={more.href} className="text-[0.9375rem] underline underline-offset-4 hover:decoration-2">
            {more.label}
          </Link>
        )}
      </div>
      {children.length > 0 ? <ul className="mt-3 border-t border-espresso-200">{children}</ul> : <p className="mt-3 border-y border-espresso-200 py-6 text-espresso-700">{empty}</p>}
    </section>
  );
}

function Item({ href, title, detail, badge }: { href: string; title: string; detail: string; badge: ReactNode }) {
  return (
    <li className="flex items-start justify-between gap-4 border-b border-espresso-200 py-3">
      <div className="min-w-0">
        <Link href={href} className={`${cellLink} break-words`}>
          {title}
        </Link>
        <p className="text-sm text-espresso-700">{detail}</p>
      </div>
      {badge}
    </li>
  );
}
