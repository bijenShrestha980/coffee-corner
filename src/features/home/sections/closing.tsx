import { BEAN_CUT } from "@/components/brand/bean-paths";
import { ButtonLink, TextLink } from "@/components/ui/button-link";

import type { HomeContent } from "../types";

export function Closing({ content }: { content: HomeContent["closing"] }) {
  return (
    <section className="gutter relative isolate overflow-clip bg-caramel py-[clamp(5rem,12vw,11rem)] text-white">
      <svg viewBox="0 0 172 347" aria-hidden="true" className="parallax absolute -top-[12%] right-[2%] -z-10 h-[124%] fill-caramel-800">
        <path d={BEAN_CUT} />
      </svg>
      <h2 className="reveal-heading max-w-[11em] text-display">{content.title}</h2>
      <p className="mt-7 max-w-[48ch] text-lead">{content.body}</p>
      <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-3">
        <ButtonLink href={content.primary.href}>{content.primary.label}</ButtonLink>
        <TextLink href={content.secondary.href}>{content.secondary.label}</TextLink>
      </div>
    </section>
  );
}
