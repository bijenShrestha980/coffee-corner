import Image from "next/image";

import type { HomeContent } from "../types";

export function Reasons({ content }: { content: HomeContent["reasons"] }) {
  if (content.items.length === 0) return null;
  return (
    <section className="gutter relative isolate overflow-clip bg-caramel-100 pt-[clamp(4.5rem,9.5vw,9rem)]">
      <div aria-hidden="true" className="contours absolute inset-0 -z-10 text-white/70" />
      <div className="grid gap-x-[6vw] gap-y-14 lg:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col justify-between gap-10">
          <h2 className="reveal-heading max-w-[9em] text-display">{content.title}</h2>
          {content.photo && (
            <Image
              src={content.photo.src}
              alt={content.photo.alt}
              width={1010}
              height={742}
              sizes="(min-width: 1024px) 50vw, 95vw"
              className="h-auto w-full mix-blend-multiply max-lg:hidden"
            />
          )}
        </div>
        <ul className="grid content-center gap-y-12 pb-[clamp(4.5rem,9.5vw,9rem)]">
          {content.items.map((item) => (
            <li key={item.title} className="reveal">
              <h3 className="text-[clamp(1.7rem,3vw,2.75rem)] leading-tight tracking-[-0.035em] text-caramel">{item.title}</h3>
              <p className="mt-2 max-w-[40ch] text-lead">{item.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
