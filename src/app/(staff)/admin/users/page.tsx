import type { Metadata } from "next";

import { allRoles, roleCatalogue } from "@/auth/permissions";
import { requireStaffPage } from "@/auth/staff";
import { setDisabledAction } from "@/features/admin/actions/staff";
import { ActionButton } from "@/features/admin/components/action-button";
import { AdminHead, Badge, Table } from "@/features/admin/components/page-parts";
import { InviteStaff, ResendInvitation, RoleSelect } from "@/features/admin/components/staff-forms";
import { StaffTabs } from "@/features/admin/components/staff-tabs";
import { formatDateTime } from "@/lib/dates";
import { listRoleGrants, listStaff } from "@/server/staff";

export const metadata: Metadata = { title: "Staff" };

export default async function UsersPage() {
  const me = await requireStaffPage("users.manage");
  const [people, grants] = await Promise.all([listStaff(), listRoleGrants()]);
  const mayManage = (role: string) => (grants[role] ?? []).every((permission) => me.permissions.has(permission));
  const roles = allRoles.map((key) => ({ value: key, label: roleCatalogue[key].name }));
  return (
    <>
      <AdminHead title="Staff">
        <InviteStaff roles={roles.filter(({ value }) => mayManage(value))} />
      </AdminHead>
      <StaffTabs current="/admin/users" />
      <Table label="Staff accounts" head={["Name", "Role", "Last sign-in", "Account"]}>
        {people.map((person) => {
          const editable = person.id !== me.id && mayManage(person.role);
          return (
            <tr key={person.id}>
              <td className="max-w-[18rem] break-words">
                <span className="font-medium">{person.name}</span>
                {person.id === me.id && " (you)"}
                <span className="block text-espresso-700">{person.email}</span>
              </td>
              <td>{editable && !person.disabledAt ? <RoleSelect id={person.id} name={person.name} role={person.role} roles={roles.filter(({ value }) => mayManage(value))} /> : roleCatalogue[person.role as keyof typeof roleCatalogue]?.name}</td>
              <td>{person.lastSignIn ? formatDateTime(person.lastSignIn) : "Never"}</td>
              <td>
                {person.disabledAt ? <Badge tone="bad">Disabled</Badge> : person.hasPassword ? <Badge tone="good">Active</Badge> : <Badge tone="attention">Invited</Badge>}
                {editable && (
                  <div className="-ml-2.5 flex flex-wrap">
                    {!person.hasPassword && !person.disabledAt && <ResendInvitation id={person.id} name={person.name} />}
                    {person.disabledAt ? (
                      <ActionButton look="quiet" action={setDisabledAction.bind(null, person.id, false)}>
                        Enable<span className="sr-only"> {person.name}</span>
                      </ActionButton>
                    ) : (
                      <ActionButton look="quiet" action={setDisabledAction.bind(null, person.id, true)} confirm={{ title: `Disable the account of ${person.name}?`, body: "They are signed out everywhere and cannot sign in again until you enable the account. What they wrote stays.", label: "Disable account" }}>
                        Disable<span className="sr-only"> {person.name}</span>
                      </ActionButton>
                    )}
                  </div>
                )}
              </td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}
