import type { Metadata } from "next";

import { requireStaffPage } from "@/auth/staff";
import { activityDetail, activityLabel } from "@/features/admin/activity-labels";
import { AdminHead, Filters, Nothing, Pagination, Table } from "@/features/admin/components/page-parts";
import { formatDateTime } from "@/lib/dates";
import { listAuthors } from "@/server/admin/content";
import { activityAreas, listActivity } from "@/server/admin/overview";
import { pageSize, readPage, readQuery, type SearchParams } from "@/server/admin/query";

export const metadata: Metadata = { title: "Activity" };

export default async function ActivityPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaffPage("activity.view");
  const { page: pageValue, ...filters } = await readQuery(searchParams, ["q", "area", "person", "page"]);
  const page = readPage(pageValue);
  const [{ rows, total }, people] = await Promise.all([listActivity(filters, page), listAuthors()]);
  return (
    <>
      <AdminHead title="Activity" />
      <Filters
        action="/admin/activity"
        search="Search titles"
        values={filters}
        filters={[
          { name: "area", label: "Area", all: "Everything", options: Object.entries(activityAreas).map(([value, { label }]) => ({ value, label })) },
          { name: "person", label: "Person", all: "Everyone", options: people.map(({ id, name }) => ({ value: id, label: name })) },
        ]}
      />
      {rows.length === 0 ? (
        <Nothing>Nothing matches these filters.</Nothing>
      ) : (
        <Table label="Activity" head={["Time", "Who", "What"]}>
          {rows.map((entry) => (
            <tr key={entry.id}>
              <td className="whitespace-nowrap">
                <time dateTime={entry.createdAt.toISOString()}>{formatDateTime(entry.createdAt)}</time>
              </td>
              <td>{entry.actor ?? (entry.action.startsWith("auth.") ? "Not signed in" : entry.action === "appointment.requested" ? "Visitor" : "Server command or former staff")}</td>
              <td className="break-words">
                {activityLabel(entry.action)}
                {activityDetail(entry) && <span className="text-espresso-700">: {activityDetail(entry)}</span>}
              </td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination path="/admin/activity" page={page} total={total} size={pageSize} values={filters} />
    </>
  );
}
