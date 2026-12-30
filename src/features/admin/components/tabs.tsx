"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

/** Links between the views of one section, such as posts, categories and tags. */
export function Tabs({ label, items, current }: { label: string; items: { label: string; href: string }[]; current: string }) {
  const list = useRef<HTMLUListElement>(null);
  // On a phone the row scrolls sideways, so the current tab may start out of sight.
  useEffect(() => {
    const active = list.current?.querySelector<HTMLElement>("[aria-current]");
    if (active && list.current?.parentElement) list.current.parentElement.scrollLeft = active.offsetLeft - 48;
  }, [current]);
  return (
    <nav aria-label={label} className="relative mb-7 overflow-x-auto border-b border-espresso-200">
      <ul ref={list} className="flex gap-6">
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href} aria-current={item.href === current ? "page" : undefined} className="block border-b-2 border-transparent py-2.5 whitespace-nowrap -outline-offset-3 hover:border-espresso-300 aria-[current=page]:border-espresso aria-[current=page]:font-medium">
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
