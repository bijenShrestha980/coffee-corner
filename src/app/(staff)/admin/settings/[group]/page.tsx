import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { requireStaffPage } from "@/auth/staff";
import { sendTestEmailAction } from "@/features/admin/actions/site";
import { ActionButton } from "@/features/admin/components/action-button";
import { AdminHead, Badge, Table } from "@/features/admin/components/page-parts";
import { Tabs } from "@/features/admin/components/tabs";
import { SettingsForm } from "@/features/admin/form/connected-forms";
import { settingsForms } from "@/features/admin/form/sets";
import { emailName, emailStatusLabels } from "@/features/admin/labels";
import { formatDateTime } from "@/lib/dates";
import { listDeliveries } from "@/server/admin/overview";
import { isSettingsGroup, settingsPermissions } from "@/server/admin/site";
import { getSettings, type SettingsGroup } from "@/server/settings";
import { getServiceStatus } from "@/server/status";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsGroupPage({ params }: { params: Promise<{ group: string }> }) {
  const { group } = await params;
  if (!isSettingsGroup(group)) notFound();
  const staff = await requireStaffPage(settingsPermissions[group]);
  const allowed = (Object.keys(settingsForms) as SettingsGroup[]).filter((key) => staff.permissions.has(settingsPermissions[key]));
  const values = await getSettings(group);
  return (
    <>
      <AdminHead title="Settings" />
      <Tabs label="Settings" current={`/admin/settings/${group}`} items={allowed.map((key) => ({ label: settingsForms[key].title, href: `/admin/settings/${key}` }))} />
      {(group === "email" || group === "notifications") && <Service name={group === "email" ? "Email" : "Push notifications"} />}
      <div className="max-w-3xl">
        <SettingsForm key={group} group={group} fields={settingsForms[group].fields} values={values} />
      </div>
      {group === "email" && <Deliveries />}
      {group === "notifications" && <p className="mt-6 max-w-[65ch] text-[0.9375rem] text-espresso-700">Everyone turns on push notifications for their own phone or computer under their name at the top of the page.</p>}
    </>
  );
}

function Service({ name }: { name: string }) {
  const service = getServiceStatus().find((status) => status.name === name);
  if (!service) return null;
  return (
    <p className="mb-8 flex flex-wrap items-center gap-x-3 gap-y-1">
      <Badge tone={service.state === "missing" ? "attention" : "calm"}>{service.state === "connected" ? "Connected" : service.state === "local" ? "This computer only" : "Not set up"}</Badge>
      {service.detail}
    </p>
  );
}

async function Deliveries() {
  const emails = await listDeliveries();
  return (
    <section className="mt-12">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg">Latest emails</h2>
        <div className="flex flex-wrap gap-2">
          <ActionButton action={sendTestEmailAction} done="Sent.">
            Send a test email
          </ActionButton>
        </div>
      </div>
      {emails.length === 0 ? (
        <p className="text-espresso-700">No email has been sent yet.</p>
      ) : (
        <Table label="Latest emails" head={["Email", "To", "Time", "Result"]}>
          {emails.map((email) => (
            <tr key={email.id}>
              <td>{emailName(email.template)}</td>
              <td className="max-w-[18rem] break-words">{email.recipient}</td>
              <td className="whitespace-nowrap">{formatDateTime(email.createdAt)}</td>
              <td className="max-w-[18rem] break-words">
                <Badge tone={email.status === "failed" ? "bad" : "calm"}>{emailStatusLabels[email.status]}</Badge>
                {email.error && <span className="mt-1 block text-sm text-danger">{email.error}</span>}
              </td>
            </tr>
          ))}
        </Table>
      )}
    </section>
  );
}
