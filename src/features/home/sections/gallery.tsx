import Image from "next/image";

import { TextLink } from "@/components/ui/button-link";
import { cn } from "@/lib/cn";

import type { GalleryPhoto } from "../types";

const spans = ["col-span-4 row-span-2", "col-span-2", "col-span-2", "col-span-2", "col-span-4"];

export function Gallery({ photos }: { photos: GalleryPhoto[] }) {
  if (photos.length === 0) return null;
  return (
    <section className="gutter section bg-caramel text-white">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <h2 className="reveal-heading text-display">Inside the school</h2>
        <TextLink href="/gallery" className="font-semibold">
          Open the gallery
        </TextLink>
      </div>
      <ul className="mt-14 grid auto-rows-[clamp(8rem,19vw,18rem)] grid-cols-6 gap-3 sm:gap-5">
        {photos.slice(0, 5).map((photo, i) => (
          <li key={photo.id} className={cn("relative overflow-hidden bg-caramel-800", spans[i])}>
            <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 640px) 60vw, 90vw" className="parallax scale-125 object-cover" />
          </li>
        ))}
      </ul>
    </section>
  );
}
