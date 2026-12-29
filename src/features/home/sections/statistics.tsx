import { Counter } from "@/components/motion/counter";

import type { Statistic } from "../types";

export function Statistics({ items }: { items: Statistic[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-label="Coffee Corner in numbers" className="gutter bg-caramel py-[clamp(3.5rem,7vw,6.5rem)] text-white">
      <dl className="flex flex-wrap justify-between gap-x-16 gap-y-10">
        {items.map((item) => (
          <div key={item.id} className="flex flex-col-reverse">
            <dt className="mt-3 text-lead text-white">{item.label}</dt>
            <dd className="text-hero font-semibold">
              <Counter value={item.value} />
              {item.suffix}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
