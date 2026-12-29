import Image from "next/image";

import { Bean } from "@/components/brand/bean";
import { TextLink } from "@/components/ui/button-link";

import type { HomeContent } from "../types";

export function Intro({ content }: { content: HomeContent["intro"] }) {
  const [main, detail] = content.photos;
  return (
    <section className="gutter section overflow-clip">
      <div className="grid items-center gap-x-[7vw] gap-y-16 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <h2 className="reveal-heading max-w-[10em] text-display">{content.title}</h2>
          <div className="reveal">
            <p className="mt-8 max-w-[46ch] text-lead">{content.body}</p>
            <TextLink href={content.link.href} className="mt-5 font-semibold text-caramel">
              {content.link.label}
            </TextLink>
          </div>
        </div>
        {main && (
          <div className="relative pb-[16%]">
            <Bean className="parallax-strong absolute -top-[16%] -right-[9%] h-[72%] w-auto rotate-[18deg]" bodyClassName="fill-caramel-200" />
            <div className="relative aspect-[845/594] overflow-hidden">
              <Image src={main.src} alt={main.alt} fill sizes="(min-width: 1024px) 48vw, 90vw" className="parallax scale-[1.2] object-cover" />
            </div>
            {detail && (
              <div className="parallax absolute right-[5%] bottom-0 aspect-[838/766] w-[30%] overflow-hidden border-4 lg:w-[34%] lg:border-8 border-white">
                <Image src={detail.src} alt={detail.alt} fill sizes="(min-width: 1024px) 20vw, 38vw" className="object-cover" />
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
