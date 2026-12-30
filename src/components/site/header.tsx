"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { type CustomLogo, Logo } from "@/components/brand/logo";
import { cn } from "@/lib/cn";
import { mainNavigation } from "@/lib/navigation";

import { MobileMenu } from "./mobile-menu";

export function Header({ name, logo }: { name: string; logo: CustomLogo | null }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "site-header gutter fixed inset-x-0 top-0 z-40 text-white transition-[background-color,padding] duration-300",
        scrolled ? "bg-espresso py-3" : "py-6",
      )}
    >
      <div className="flex items-center justify-between gap-8">
        <Link href="/" aria-label={`${name} home`} className="shrink-0">
          <Logo reversed custom={logo} priority className={cn("transition-[width] duration-300", scrolled ? "w-40" : "w-48 lg:w-54")} />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-7 text-[0.95rem] font-medium lg:flex">
          {mainNavigation.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="relative py-2 after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-300 after:ease-pour hover:after:scale-x-100 aria-[current=page]:after:scale-x-100"
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <MobileMenu logo={logo} />
      </div>
    </header>
  );
}
