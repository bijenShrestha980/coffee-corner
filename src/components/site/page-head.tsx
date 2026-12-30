import type { ReactNode } from "react";

import { BEAN_CUT } from "@/components/brand/bean-paths";
import { RiseText } from "@/components/motion/rise-text";
import { cn } from "@/lib/cn";

const tones = {
  espresso: { ground: "bg-espresso", shape: "fill-espresso-800", lead: "text-caramel-100" },
  caramel: { ground: "bg-caramel", shape: "fill-caramel-800", lead: "text-white" },
};

type PageHeadProps = { title: string; lead?: string; tone?: keyof typeof tones; children?: ReactNode };

/** Dark band at the top of each page. The site header sits on it, so its text is always readable. */
export function PageHead({ title, lead, tone = "espresso", children }: PageHeadProps) {
  const { ground, shape, lead: leadColour } = tones[tone];
  return (
    <div className={cn("gutter relative isolate overflow-clip pt-[clamp(9rem,17vw,14rem)] pb-[clamp(3rem,6vw,5.5rem)] text-white", ground)}>
      <svg viewBox="0 0 172 347" aria-hidden="true" className={cn("absolute top-24 right-[4%] -z-10 h-[125%] max-sm:-right-[12%]", shape)}>
        <path d={BEAN_CUT} />
      </svg>
      <h1 className="max-w-[13em] text-display">
        <RiseText text={title} />
      </h1>
      {lead && <p className={cn("rise-soft mt-6 max-w-[52ch] text-lead", leadColour)}>{lead}</p>}
      {children}
    </div>
  );
}
