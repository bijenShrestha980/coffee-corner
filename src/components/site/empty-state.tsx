import type { ReactNode } from "react";

/** Shown when a list has nothing to show yet. Always says what the visitor can do instead. */
export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="gutter section">
      <h2 className="max-w-[18em] text-title">{title}</h2>
      <div className="mt-4 max-w-[52ch]">{children}</div>
    </section>
  );
}
