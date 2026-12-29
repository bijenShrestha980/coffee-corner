import Image from "next/image";

import { ButtonLink } from "@/components/ui/button-link";

import type { HomeContent } from "../types";

export function Certificate({ content }: { content: HomeContent["certificate"] }) {
  return (
    <section className="grid overflow-clip bg-espresso text-white lg:grid-cols-[1fr_1.6fr]">
      <div className="gutter order-2 self-center py-[clamp(3.5rem,8vw,8rem)] lg:order-1 lg:pr-0">
        <h2 className="reveal-heading max-w-[8em] text-display">{content.title}</h2>
        <p className="mt-7 max-w-[42ch] text-lead text-caramel-100">{content.body}</p>
        <ButtonLink href={content.link.href} className="mt-9">
          {content.link.label}
        </ButtonLink>
      </div>
      <div className="relative order-1 aspect-[5/4] overflow-hidden lg:order-2 lg:aspect-auto lg:min-h-[min(46rem,56vw)] lg:[clip-path:polygon(13%_0,100%_0,100%_100%,0_100%)]">
        <Image
          src={content.photo.src}
          alt={content.photo.alt}
          fill
          sizes="(min-width: 1024px) 90vw, 170vw"
          className="parallax scale-[1.22] object-cover object-[38%_50%]"
        />
      </div>
    </section>
  );
}
