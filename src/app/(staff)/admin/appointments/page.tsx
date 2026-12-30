import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { requireStaffPage } from "@/auth/staff";
import { AdminLink } from "@/components/ui/admin-button";
import { AdminHead, AppointmentBadge, cellLink, Filters, Nothing, Pagination, Table } from "@/features/admin/components/page-parts";
import { Tabs } from "@/features/admin/components/tabs";
import { appointmentStatusLabels } from "@/features/admin/labels";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/dates";
import { type AppointmentFilters, getCalendar, listAppointments } from "@/server/admin/appointments";
import { listAppointmentTypesForStaff } from "@/server/admin/content";
import { pageSize, readPage, readQuery, type SearchParams } from "@/server/admin/query";

export const metadata: Metadata = { title: "Appointments" };

const path = "/admin/appointments";
const views = [
  { label: "Upcoming", href: path },
  { label: "Calendar", href: `${path}?view=calendar` },
  { label: "Past", href: `${path}?view=past` },
  { label: "All", href: `${path}?view=all` },
  { label: "Archive", href: `${path}?view=archived` },
];

export default async function AppointmentsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaffPage("appointments.manage");
  const { page, month, ...filters } = await readQuery(searchParams, ["q", "status", "type", "view", "page", "month"]);
  const current = views.find(({ href }) => href === `${path}?view=${filters.view}`)?.href ?? path;
  return (
    <>
      <AdminHead title="Appointments">
        <AdminLink href={`${path}/availability`}>Availability</AdminLink>
      </AdminHead>
      <Tabs label="Appointment views" current={current} items={views} />
      {filters.view === "calendar" ? <Calendar month={month} /> : <List filters={filters} page={readPage(page)} />}
    </>
  );
}

async function List({ filters, page }: { filters: AppointmentFilters; page: number }) {
  const [{ rows, total }, types] = await Promise.all([listAppointments(filters, page), listAppointmentTypesForStaff()]);
  const filtered = Boolean(filters.q || filters.status || filters.type);
  return (
    <>
      <Filters
        action={path}
        search="Search name, contact or message"
        values={{ q: filters.q, status: filters.status, type: filters.type }}
        keep={{ view: filters.view }}
        filters={[
          { name: "status", label: "Status", all: "Any status", options: Object.entries(appointmentStatusLabels).map(([value, label]) => ({ value, label })) },
          { name: "type", label: "Type", all: "Any type", options: types.map(({ id, name }) => ({ value: id, label: name })) },
        ]}
      />
      {rows.length === 0 ? (
        <Nothing>{filtered ? "No appointment matches these filters." : "There is nothing here."}</Nothing>
      ) : (
        <Table label="Appointments" head={["Time", "Name", "Type", "Status"]}>
          {rows.map((row) => (
            <tr key={row.id}>
              <td className="whitespace-nowrap">
                <Link href={`${path}/${row.id}`} className={cellLink}>
                  {formatDateTime(row.startsAt)}
                </Link>
              </td>
              <td className="max-w-[16rem] break-words">
                {row.name}
                <span className="block text-espresso-700">{row.email}</span>
              </td>
              <td>{row.type}</td>
              <td>
                <AppointmentBadge status={row.status} />
              </td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination path={path} page={page} total={total} size={pageSize} values={filters} />
    </>
  );
}

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const monthName = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const dayName = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

async function Calendar({ month: wanted }: { month: string }) {
  const { month, previous, next, days } = await getCalendar(wanted);
  const busy = days.filter((day) => day.inMonth && (day.appointments.length > 0 || day.closed));
  const href = (to: string) => `${path}?view=calendar&month=${to}`;
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <h2 className="w-full text-lg sm:mr-3 sm:w-auto sm:min-w-44">{monthName.format(new Date(`${month}-01T00:00:00Z`))}</h2>
        <AdminLink href={href(previous)} aria-label="Previous month">
          <ChevronLeft aria-hidden="true" />
        </AdminLink>
        <AdminLink href={href(next)} aria-label="Next month">
          <ChevronRight aria-hidden="true" />
        </AdminLink>
        <AdminLink href={`${path}?view=calendar`}>Today</AdminLink>
      </div>

      {/* Phones get a list of the busy days. A month grid would be too small to read. */}
      <ul className="border-t border-espresso-200 md:hidden">
        {busy.length === 0 && <li className="border-b border-espresso-200 py-8 text-espresso-700">Nothing is planned this month.</li>}
        {busy.map((day) => (
          <li key={day.date} className="border-b border-espresso-200 py-4">
            <h3>{dayName.format(new Date(`${day.date}T00:00:00Z`))}</h3>
            <DayContent day={day} />
          </li>
        ))}
      </ul>

      <table className="hidden w-full table-fixed border-collapse text-left text-sm md:table">
        <caption className="sr-only">Appointments in {monthName.format(new Date(`${month}-01T00:00:00Z`))}</caption>
        <thead>
          <tr>
            {weekdays.map((name) => (
              <th key={name} scope="col" className="pb-2 font-medium text-espresso-700">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: days.length / 7 }, (_, week) => days.slice(week * 7, week * 7 + 7)).map((week) => (
            <tr key={week[0]!.date}>
              {week.map((day) => (
                <td key={day.date} className={cn("h-28 border border-espresso-200 p-1.5 align-top", day.closed && "bg-caramel-100")}>
                  <span className={cn("inline-block min-w-6 px-1 text-center font-medium", !day.inMonth && "font-normal text-espresso-600", day.isToday && "bg-espresso text-white")}>
                    <span className="sr-only">{dayName.format(new Date(`${day.date}T00:00:00Z`))}</span>
                    <span aria-hidden="true">{Number(day.date.slice(8))}</span>
                  </span>
                  <DayContent day={day} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

type Day = Awaited<ReturnType<typeof getCalendar>>["days"][number];

function DayContent({ day }: { day: Day }) {
  return (
    <>
      {day.closed && <p className="px-1 text-espresso-700">{day.closed}</p>}
      <ul className="mt-1 grid grid-cols-[minmax(0,1fr)] gap-1">
        {day.appointments.map((item) => (
          <li key={item.id}>
            <Link
              href={`${path}/${item.id}`}
              title={`${item.name}, ${item.type}, ${appointmentStatusLabels[item.status]}`}
              className={cn("block truncate px-1.5 py-1 outline-offset-1 max-md:py-2", item.status === "pending" ? "bg-caramel text-white hover:bg-espresso" : item.status === "completed" ? "bg-espresso-200 hover:bg-espresso-300" : "bg-success text-white hover:bg-espresso")}
            >
              {item.time} {item.name}
              <span className="sr-only">, {appointmentStatusLabels[item.status]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
