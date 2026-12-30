"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { type CustomLogo, Logo } from "@/components/brand/logo";
import { cn } from "@/lib/cn";
import { openDialog } from "@/lib/open-dialog";

type Groups = { label: string; items: { label: string; href: string }[] }[];

function Items({ groups }: { groups: Groups }) {
  const pathname = usePathname();
  return groups.map((group) => (
    <div key={group.label} className="mt-7 first:mt-0">
      <h2 className="px-3 text-sm font-normal text-caramel-200">{group.label}</h2>
      <ul className="mt-1.5">
        {group.items.map(({ label, href }) => {
          const active = href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined} className={cn("block px-3 py-2 text-[0.9375rem] outline-white hover:bg-espresso-800", active && "bg-white font-medium text-espresso hover:bg-white")}>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  ));
}

export function AdminSidebar({ groups, logo }: { groups: Groups; logo: CustomLogo | null }) {
  return (
    <div className="sticky top-0 hidden h-dvh overflow-y-auto bg-espresso px-4 py-6 text-white lg:block">
      <Link href="/admin" className="mb-9 ml-3 block w-fit outline-white">
        <Logo reversed custom={logo} className="w-40" />
      </Link>
      <nav aria-label="Admin">
        <Items groups={groups} />
      </nav>
    </div>
  );
}

export function AdminMenu({ groups, logo }: { groups: Groups; logo: CustomLogo | null }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  useEffect(() => dialog.current?.close(), [pathname]);
  return (
    <div className="lg:hidden">
      <button type="button" aria-haspopup="dialog" onClick={() => openDialog(dialog.current)} className="-ml-2 grid size-12 cursor-pointer place-items-center">
        <Menu aria-hidden="true" className="size-6" />
        <span className="sr-only">Open menu</span>
      </button>
      <dialog ref={dialog} aria-label="Menu" className="m-0 h-dvh max-h-none w-[min(20rem,88vw)] max-w-none overflow-y-auto bg-espresso px-4 py-4 text-white backdrop:bg-espresso-950/60">
        <div className="mb-6 flex items-center justify-between pl-3">
          <Logo reversed custom={logo} className="w-40" />
          <button type="button" onClick={() => dialog.current?.close()} className="grid size-12 cursor-pointer place-items-center outline-white">
            <X aria-hidden="true" className="size-6" />
            <span className="sr-only">Close menu</span>
          </button>
        </div>
        <nav aria-label="Admin">
          <Items groups={groups} />
        </nav>
      </dialog>
    </div>
  );
}
