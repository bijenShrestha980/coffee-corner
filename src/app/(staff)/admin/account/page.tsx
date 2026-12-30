import type { Metadata } from "next";

import { requireStaffPage } from "@/auth/staff";
import { env } from "@/env";
import { PasswordChangeForm } from "@/features/account/password-change-form";
import { PushSwitch } from "@/features/account/push-switch";
import { AdminHead } from "@/features/admin/components/page-parts";
import { OwnName } from "@/features/admin/components/staff-forms";

export const metadata: Metadata = { title: "Your account" };

export default async function AccountPage() {
  const staff = await requireStaffPage();
  return (
    <>
      <AdminHead title="Your account" />
      <p>
        {staff.email}, {staff.roles.map(({ name }) => name).join(", ")}
      </p>
      <section className="mt-10">
        <OwnName name={staff.name} />
      </section>
      <section className="mt-12">
        <h2 className="mb-4 text-lg">Password</h2>
        <PasswordChangeForm />
      </section>
      <section className="mt-12 max-w-xl">
        <h2 className="mb-4 text-lg">Push notifications</h2>
        {env.ONESIGNAL_APP_ID ? <PushSwitch appId={env.ONESIGNAL_APP_ID} staffId={staff.id} /> : <p className="text-espresso-700">Not set up for this website yet. New enquiries and appointments still appear under the bell at the top, and by email.</p>}
      </section>
    </>
  );
}
