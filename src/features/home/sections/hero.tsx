import { RiseText } from "@/components/motion/rise-text";
import { ButtonLink, TextLink } from "@/components/ui/button-link";

import { HeroStage } from "../hero/hero-stage";
import type { HomeContent } from "../types";

export function Hero({ content }: { content: HomeContent["hero"] }) {
  return (
    <section className="gutter relative isolate flex min-h-[max(100svh,40rem)] items-end overflow-clip bg-espresso text-white">
      <HeroStage />
      {/* Lets the pointer reach the bean and the pause button behind the empty parts of this block. */}
      <div className="pointer-events-none max-w-[46rem] pt-[42svh] pb-[clamp(2.5rem,6vw,6rem)] lg:pt-40">
        <h1 className="pointer-events-auto text-hero lg:max-w-[6.2em]">
          <RiseText text={content.title} />
        </h1>
        <p className="rise-soft mt-7 max-w-[46ch] text-lead text-caramel-100">{content.intro}</p>
        <div className="rise-soft mt-9 flex flex-wrap items-center gap-x-8 gap-y-3 *:pointer-events-auto">
          <ButtonLink href={content.primary.href}>{content.primary.label}</ButtonLink>
          <TextLink href={content.secondary.href}>{content.secondary.label}</TextLink>
        </div>
      </div>
    </section>
  );
}
