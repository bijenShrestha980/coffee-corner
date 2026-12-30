import { Bell } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { requireStaffPage } from "@/auth/staff";
import { SignOutButton } from "@/features/account/sign-out-button";
import { AdminMenu, AdminSidebar } from "@/features/admin/components/menu";
import { navigationFor } from "@/features/admin/navigation";
import { countUnread } from "@/server/admin/overview";
import { getSettings } from "@/server/settings";

// iPhones allow push notifications only for a site on the Home Screen that has a manifest.
export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin" }, manifest: "/staff.webmanifest" };

/** Every admin page also calls requireStaffPage itself: a layout does not run again on each navigation. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaffPage();
  const [unread, { logo }] = await Promise.all([countUnread(staff.id), getSettings("general")]);
  const groups = navigationFor(staff.permissions);
  return (
    <div className="lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <a href="#main" className="fixed top-3 left-3 z-50 -translate-y-24 bg-white px-5 py-3 font-semibold text-espresso focus:translate-y-0">
        Skip to content
      </a>
      <AdminSidebar groups={groups} logo={logo} />
      <div className="min-w-0">
        <header className="flex items-center justify-between gap-4 border-b border-espresso-200 px-5 py-1.5 sm:px-8">
          <AdminMenu groups={groups} logo={logo} />
          <Link href="/" target="_blank" className="hidden py-2 text-[0.9375rem] underline-offset-4 hover:underline sm:block">
            View website
          </Link>
          <div className="ml-auto flex items-center gap-x-5 text-[0.9375rem]">
            <Link href="/admin/notifications" className="relative grid size-12 place-items-center hover:bg-caramel-100">
              <Bell aria-hidden="true" className="size-5" />
              <span className="sr-only">Notifications{unread > 0 && `, ${unread} unread`}</span>
              {unread > 0 && (
                <span aria-hidden="true" className="absolute top-1 right-0.5 min-w-5 bg-caramel px-1 text-center text-xs leading-5 font-semibold text-white">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>
            <Link href="/admin/account" className="max-w-[12rem] truncate py-2 underline-offset-4 hover:underline">
              {staff.name}
            </Link>
            <SignOutButton />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-5 py-8 outline-none sm:px-8 sm:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
