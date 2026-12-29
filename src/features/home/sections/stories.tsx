import Link from "next/link";

import type { StoryPreview } from "../types";

const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kathmandu" });

export function Stories({ items }: { items: StoryPreview[] }) {
  if (items.length === 0) return null;
  return (
    <section className="gutter section">
      <h2 className="reveal-heading text-display">News and blog</h2>
      <ul className="mt-12 border-b border-espresso-300">
        {items.map((item) => (
          <li key={item.id} className="group relative grid items-baseline gap-x-10 gap-y-1 border-t border-espresso-300 py-7 md:grid-cols-[1fr_auto]">
            <h3 className="text-title transition-transform duration-300 ease-pour group-hover:translate-x-3">
              <Link href={item.href} className="after:absolute after:inset-0">
                {item.title}
              </Link>
            </h3>
            <p className="text-caramel">
              {item.kind}, <time dateTime={item.publishedAt}>{date.format(new Date(item.publishedAt))}</time>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
