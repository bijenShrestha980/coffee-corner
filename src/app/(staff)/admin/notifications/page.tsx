import type { Metadata } from "next";
import Link from "next/link";

import { requireStaffPage } from "@/auth/staff";
import { markReadAction } from "@/features/admin/actions/staff";
import { ActionButton } from "@/features/admin/components/action-button";
import { AdminHead, Badge, cellLink, Nothing, Pagination } from "@/features/admin/components/page-parts";
import { formatDateTime } from "@/lib/dates";
import { countUnread, listNotifications } from "@/server/admin/overview";
import { pageSize, readPage, readQuery, type SearchParams } from "@/server/admin/query";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage({ searchParams }: { searchParams: SearchParams }) {
  const staff = await requireStaffPage();
  const page = readPage((await readQuery(searchParams, ["page"])).page);
  const [{ rows, total }, unread] = await Promise.all([listNotifications(staff.id, page), countUnread(staff.id)]);
  return (
    <>
      <AdminHead title="Notifications">{unread > 0 && <ActionButton action={markReadAction.bind(null, undefined)}>Mark all as read</ActionButton>}</AdminHead>
      {rows.length === 0 ? (
        <Nothing>Nothing yet. New enquiries and appointment requests appear here.</Nothing>
      ) : (
        <ul className="border-t border-espresso-200">
          {rows.map((notice) => (
            <li key={notice.id} className="flex items-start justify-between gap-4 border-b border-espresso-200 py-3.5">
              <div className="min-w-0">
                {notice.href ? (
                  <Link href={notice.href} className={`${cellLink} break-words`}>
                    {notice.title}
                  </Link>
                ) : (
                  <p className="font-medium">{notice.title}</p>
                )}
                <p className="text-[0.9375rem] break-words text-espresso-700">{[notice.body, formatDateTime(notice.createdAt)].filter(Boolean).join(", ")}</p>
              </div>
              {!notice.readAt && <Badge tone="attention">New</Badge>}
            </li>
          ))}
        </ul>
      )}
      <Pagination path="/admin/notifications" page={page} total={total} size={pageSize} values={{}} />
    </>
  );
}
