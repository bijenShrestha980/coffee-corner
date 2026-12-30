import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { requireStaffPage } from "@/auth/staff";
import { adminButton } from "@/components/ui/admin-button";
import { AdminHead, cellLink, Filters, InquiryBadge, Nothing, Pagination, Table } from "@/features/admin/components/page-parts";
import { Tabs } from "@/features/admin/components/tabs";
import { inquiryStatusLabels } from "@/features/admin/labels";
import { formatDateTime } from "@/lib/dates";
import { listInquiries, listInquiryCourses } from "@/server/admin/inquiries";
import { pageSize, readPage, readQuery, type SearchParams } from "@/server/admin/query";

export const metadata: Metadata = { title: "Enquiries" };

const path = "/admin/inquiries";

export default async function InquiriesPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaffPage("inquiries.manage");
  const { page: pageValue, ...filters } = await readQuery(searchParams, ["q", "status", "course", "view", "page"]);
  const page = readPage(pageValue);
  const [{ rows, total }, courses] = await Promise.all([listInquiries(filters, page), listInquiryCourses()]);
  const archived = filters.view === "archived";
  const filtered = Boolean(filters.q || filters.status || filters.course);
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));

  return (
    <>
      <AdminHead title="Enquiries">
        {total > 0 && (
          // A download, not a page: the browser has to handle it itself.
          <a href={`${path}/export?${query}`} download className={adminButton()}>
            <Download aria-hidden="true" />
            Export to CSV
          </a>
        )}
      </AdminHead>
      <Tabs
        label="Enquiry lists"
        current={archived ? `${path}?view=archived` : path}
        items={[
          { label: "Inbox", href: path },
          { label: "Archive", href: `${path}?view=archived` },
        ]}
      />
      <Filters
        action={path}
        search="Search name, contact or text"
        values={{ q: filters.q, status: filters.status, course: filters.course }}
        keep={{ view: filters.view }}
        filters={[
          { name: "status", label: "Status", all: "Any status", options: Object.entries(inquiryStatusLabels).map(([value, label]) => ({ value, label })) },
          ...(courses.length > 0 ? [{ name: "course", label: "Course", all: "Any course", options: courses.map(({ id, title }) => ({ value: id, label: title })) }] : []),
        ]}
      />
      {rows.length === 0 ? (
        <Nothing>{filtered ? "No enquiry matches these filters." : archived ? "The archive is empty." : "No enquiries yet. They appear here as soon as someone uses the contact form."}</Nothing>
      ) : (
        <Table label="Enquiries" head={["Subject", "From", "Course", "Received", "Status"]}>
          {rows.map((row) => (
            <tr key={row.id}>
              <td className="max-w-[20rem]">
                <Link href={`${path}/${row.id}`} className={`${cellLink} break-words`}>
                  {row.subject}
                </Link>
              </td>
              <td className="max-w-[15rem] break-words">
                {row.name}
                <span className="block text-espresso-700">{row.email}</span>
              </td>
              <td>{row.course ?? ""}</td>
              <td className="whitespace-nowrap">{formatDateTime(row.createdAt)}</td>
              <td>
                <InquiryBadge status={row.status} />
              </td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination path={path} page={page} total={total} size={pageSize} values={filters} />
    </>
  );
}
