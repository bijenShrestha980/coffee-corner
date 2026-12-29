import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";

import { requireStaffPage } from "@/auth/staff";
import { db } from "@/db";
import { activityLogs, users } from "@/db/schema";
import { activityLabel } from "@/features/admin/activity-labels";
import { getServiceStatus, type ServiceStatus } from "@/server/status";

export const metadata: Metadata = { title: "Admin" };

const states: Record<ServiceStatus["state"], string> = { connected: "Connected", local: "This computer only", missing: "Not set up" };
const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kathmandu" });

export default async function AdminPage() {
  const staff = await requireStaffPage();
  const activity = staff.permissions.has("activity.view") ? await getRecentActivity() : null;
  const services = staff.permissions.has("system.manage") ? getServiceStatus() : null;
  return (
    <>
      <h1 className="text-[2.25rem] leading-tight tracking-[-0.03em]">Welcome, {staff.name}</h1>
      <p className="mt-3 max-w-[60ch]">You are signed in. The screens for courses, enquiries, appointments and page content are added in Phase 5.</p>

      {services && (
        <section className="mt-12">
          <h2 className="text-xl">Connected services</h2>
          <dl className="mt-4 border-t border-espresso-200">
            {services.map((service) => (
              <div key={service.name} className="grid gap-x-8 border-b border-espresso-200 py-4 sm:grid-cols-[14rem_12rem_1fr]">
                <dt className="font-medium">{service.name}</dt>
                <dd>{states[service.state]}</dd>
                <dd className="text-espresso-700">{service.detail}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {activity && (
        <section className="mt-12">
          <h2 className="text-xl">Recent activity</h2>
          <ul className="mt-4 border-t border-espresso-200">
            {activity.map((entry) => (
              <li key={entry.id} className="grid gap-x-8 border-b border-espresso-200 py-3 sm:grid-cols-[14rem_12rem_1fr]">
                <time dateTime={entry.createdAt.toISOString()} className="text-espresso-700">
                  {when.format(entry.createdAt)}
                </time>
                <span>{entry.actor ?? (entry.action.startsWith("auth.") ? "Not signed in" : "Server command")}</span>
                <span>{activityLabel(entry.action)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function getRecentActivity() {
  return db
    .select({ id: activityLogs.id, action: activityLogs.action, createdAt: activityLogs.createdAt, actor: users.name })
    .from(activityLogs)
    .leftJoin(users, eq(users.id, activityLogs.actorId))
    .orderBy(desc(activityLogs.id))
    .limit(10);
}
