import { BeanImage } from "@/components/brand/bean-image";

import type { Testimonial } from "../types";

export function Testimonials({ items }: { items: Testimonial[] }) {
  if (items.length === 0) return null;
  return (
    <section className="section overflow-clip">
      <h2 className="gutter reveal-heading text-display">From our students</h2>
      <ul
        tabIndex={0}
        aria-label="Student testimonials"
        data-lenis-prevent-touch
        className="gutter mt-14 flex snap-x snap-mandatory scroll-px-[max(5vw,1.25rem)] gap-[7vw] overflow-x-auto pb-6 [scrollbar-color:var(--color-caramel)_transparent]"
      >
        {items.map((item) => (
          <li key={item.id} className="flex w-[min(84vw,46rem)] shrink-0 snap-start flex-col gap-8 sm:flex-row sm:items-start">
            {item.photo && <BeanImage image={item.photo} sizes="10rem" className="w-32 shrink-0 sm:w-40" />}
            <figure>
              <blockquote className="text-[clamp(1.35rem,2.3vw,2.1rem)] leading-snug font-medium tracking-[-0.025em]">
                {item.quote}
              </blockquote>
              <figcaption className="mt-6">
                <span className="font-semibold">{item.name}</span>
                {item.course && <span className="block text-caramel">{item.course}</span>}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
