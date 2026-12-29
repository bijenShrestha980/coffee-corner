import Link from "next/link";

import { requireStaffPage } from "@/auth/staff";
import { Logo } from "@/components/brand/logo";
import { SignOutButton } from "@/features/account/sign-out-button";

/** Every admin page also calls requireStaffPage itself: a layout does not run again on each navigation. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaffPage();
  return (
    <>
      <header className="border-b border-espresso-200">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-3">
          <Link href="/admin" className="outline-offset-8">
            <Logo className="w-40" />
          </Link>
          <div className="flex items-center gap-6 text-[0.9375rem]">
            <p>
              {staff.name}
              <span className="text-espresso-600">, {staff.roles.map((role) => role.name).join(", ")}</span>
            </p>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-12">{children}</main>
    </>
  );
}
