import { Mail } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { requireStaffPage } from "@/auth/staff";
import { adminButton } from "@/components/ui/admin-button";
import { InquiryStatusForm } from "@/features/admin/components/entry-forms";
import { ArchiveTools, Emails, History, Notes } from "@/features/admin/components/entry-parts";
import { MarkRead } from "@/features/admin/components/mark-read";
import { AdminHead, Badge, cellLink, DetailList } from "@/features/admin/components/page-parts";
import { formatDateTime } from "@/lib/dates";
import { getInquiry } from "@/server/admin/inquiries";

export const metadata: Metadata = { title: "Enquiry" };

export default async function InquiryPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffPage("inquiries.manage");
  const { success, data: id } = z.uuid().safeParse((await params).id);
  const inquiry = success ? await getInquiry(id) : null;
  if (!inquiry) notFound();
  const archived = inquiry.deletedAt !== null;
  return (
    <>
      <MarkRead href={`/admin/inquiries/${inquiry.id}`} />
      <AdminHead title={inquiry.subject} crumbs={[{ label: "Enquiries", href: "/admin/inquiries" }]}>
        <a href={`mailto:${encodeURIComponent(inquiry.email)}?subject=${encodeURIComponent(`Re: ${inquiry.subject}`)}`} className={adminButton("primary")}>
          <Mail aria-hidden="true" />
          Reply by email
        </a>
        <ArchiveTools kind="inquiry" id={inquiry.id} archived={archived} noun="enquiry" list="/admin/inquiries?view=archived" />
      </AdminHead>
      {archived && (
        <p className="-mt-4 mb-6">
          <Badge>Archived</Badge>
        </p>
      )}
      <div className="grid items-start gap-12 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="grid min-w-0 gap-10">
          <p className="bg-caramel-100 p-5 break-words whitespace-pre-line sm:p-6">{inquiry.message}</p>
          <DetailList
            items={[
              { label: "Name", value: inquiry.name },
              { label: "Email", value: inquiry.email },
              { label: "Phone", value: inquiry.phone },
              { label: "Course", value: inquiry.course && <a href={`/courses/${inquiry.course.slug}`} target="_blank" className={cellLink}>{inquiry.course.title}</a> },
              { label: "Received", value: formatDateTime(inquiry.createdAt) },
              { label: "Privacy policy", value: `Accepted ${formatDateTime(inquiry.consentedAt)}` },
            ]}
          />
          <Notes kind="inquiry" id={inquiry.id} notes={inquiry.notes} />
        </div>
        <div className="grid min-w-0 gap-10">
          <InquiryStatusForm id={inquiry.id} status={inquiry.status} />
          <Emails kind="inquiry" id={inquiry.id} emails={inquiry.emails} />
          <History entries={inquiry.history} receivedAt={inquiry.createdAt} />
        </div>
      </div>
    </>
  );
}
