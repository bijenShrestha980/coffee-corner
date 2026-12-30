import type { Metadata } from "next";

import { allPermissions, allRoles, permissionCatalogue, roleCatalogue } from "@/auth/permissions";
import { requireStaffPage } from "@/auth/staff";
import { AdminHead } from "@/features/admin/components/page-parts";
import { RolePermissions } from "@/features/admin/components/staff-forms";
import { StaffTabs } from "@/features/admin/components/staff-tabs";
import { listRoleGrants } from "@/server/staff";

export const metadata: Metadata = { title: "Roles" };

export default async function RolesPage() {
  const me = await requireStaffPage("users.manage");
  const grants = await listRoleGrants();
  const permissions = allPermissions.map((key) => ({ key, description: permissionCatalogue[key].description, allowed: me.permissions.has(key) }));
  return (
    <>
      <AdminHead title="Roles" crumbs={[{ label: "Staff", href: "/admin/users" }]} />
      <StaffTabs current="/admin/users/roles" />
      <div className="grid gap-12">
        {allRoles.map((role) => (
          <section key={role}>
            <h2 className="text-lg">{roleCatalogue[role].name}</h2>
            <p className="mt-1 mb-5 text-[0.9375rem] text-espresso-700">{roleCatalogue[role].description}.</p>
            <RolePermissions role={role} permissions={permissions} granted={grants[role] ?? []} locked={role === "super_admin" ? "This role always has full access." : me.roles.some(({ key }) => key === role) ? "This is your own role, so someone else has to change it." : null} />
          </section>
        ))}
      </div>
    </>
  );
}
