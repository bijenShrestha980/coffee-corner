"use client";

import { useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useState } from "react";

import type { Filter } from "@/lib/filters";

export type FilterItem = {
  id: string;
  filters: string[];
  node: ReactNode;
  /** Already shown above the list, so it only appears here once a filter is chosen. */
  isLead?: boolean;
};

type FilterListProps = {
  items: FilterItem[];
  /** Buttons above the list. */
  filters: Filter[];
  /** Filters that only links use, such as blog tags. */
  hiddenFilters?: Filter[];
  label: string;
  className?: string;
  pageSize?: number;
};

const show = (items: FilterItem[], className?: string) => (
  <ul className={className}>
    {items.map((item) => (
      <li key={item.id}>{item.node}</li>
    ))}
  </ul>
);

/**
 * A list with category buttons. The choice is kept in the address (?show=...), so it can be linked and shared.
 * The page itself is built ahead of time with the full list, which search engines and slow phones get first.
 */
export function FilterList(props: FilterListProps) {
  return (
    <Suspense fallback={show(props.items.filter((item) => !item.isLead).slice(0, props.pageSize), props.className)}>
      <Filtered {...props} />
    </Suspense>
  );
}

function Filtered({ items, filters, hiddenFilters = [], label, className, pageSize = 24 }: FilterListProps) {
  const wanted = useSearchParams().get("show");
  const active = [...filters, ...hiddenFilters].find(({ slug }) => slug === wanted);
  const [limit, setLimit] = useState(pageSize);
  const matching = active ? items.filter((item) => item.filters.includes(active.slug)) : items.filter((item) => !item.isLead);

  const choose = (slug: string | null) => {
    const url = new URL(window.location.href);
    if (slug) url.searchParams.set("show", slug);
    else url.searchParams.delete("show");
    window.history.replaceState(null, "", url);
    setLimit(pageSize);
  };
  const button = (name: string, slug: string | null, pressed: boolean) => (
    <button
      key={slug ?? "all"}
      type="button"
      aria-pressed={pressed}
      onClick={() => choose(slug)}
      className="min-h-11 cursor-pointer border-b-2 border-transparent font-medium transition-colors hover:border-espresso-300 aria-pressed:border-caramel aria-pressed:text-caramel"
    >
      {name}
    </button>
  );

  return (
    <>
      {(filters.length > 1 || active) && (
        <div role="group" aria-label={label} className="mb-12 flex flex-wrap gap-x-7 gap-y-1">
          {button("All", null, !active)}
          {filters.map(({ slug, name }) => button(name, slug, slug === active?.slug))}
          {active && hiddenFilters.includes(active) && button(active.name, active.slug, true)}
        </div>
      )}
      <p role="status" className="sr-only">
        {active ? `${matching.length} shown in ${active.name}` : ""}
      </p>
      {show(matching.slice(0, limit), className)}
      {matching.length > limit && (
        <button type="button" onClick={() => setLimit(limit + pageSize)} className="mt-12 min-h-12 cursor-pointer font-semibold text-caramel underline underline-offset-4 hover:decoration-2">
          Show more
        </button>
      )}
    </>
  );
}
