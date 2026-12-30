"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, useRef, useState } from "react";

import { type CustomLogo, Logo } from "@/components/brand/logo";
import { mainNavigation } from "@/lib/navigation";
import { openDialog } from "@/lib/open-dialog";

/** Full-screen menu. The native dialog provides the focus trap, Escape key and inert background. */
export function MobileMenu({ logo }: { logo: CustomLogo | null }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  const toggle = (next: boolean) => {
    if (next) openDialog(dialog.current);
    else dialog.current?.close();
    if (next) announce(true);
  };
  const announce = (next: boolean) => {
    setOpen(next);
    window.dispatchEvent(new CustomEvent("site-menu", { detail: next }));
  };

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => toggle(true)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="-mr-2 grid size-12 place-items-center"
      >
        <Menu aria-hidden="true" className="size-7" strokeWidth={1.75} />
        <span className="sr-only">Open menu</span>
      </button>
      <dialog
        ref={dialog}
        aria-label="Menu"
        onClose={() => announce(false)}
        className="menu-dialog m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-espresso text-white backdrop:bg-espresso"
      >
        <div className="gutter flex min-h-full flex-col pt-6 pb-10">
          <div className="flex items-center justify-between">
            <Logo reversed custom={logo} className="w-48" />
            <button type="button" onClick={() => toggle(false)} className="-mr-2 grid size-12 place-items-center">
              <X aria-hidden="true" className="size-7" strokeWidth={1.75} />
              <span className="sr-only">Close menu</span>
            </button>
          </div>
          <nav aria-label="Mobile" className="mt-auto pt-12">
            <ul>
              {[...mainNavigation, { label: "Book an appointment", href: "/book" }].map((item, i) => (
                <li key={item.href} className="menu-item" style={{ "--i": i } as CSSProperties}>
                  <Link
                    href={item.href}
                    onClick={() => toggle(false)}
                    className="block py-2 text-[clamp(1.9rem,9vw,3rem)] leading-tight font-semibold tracking-[-0.04em]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </dialog>
    </div>
  );
}
