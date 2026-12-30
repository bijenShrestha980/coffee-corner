"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { type KeyboardEvent, Suspense, useRef, useState } from "react";

import type { Filter } from "@/lib/filters";
import { openDialog } from "@/lib/open-dialog";

type Item = { id: string; src: string; alt: string; width: number; height: number; caption: string | null; category: { slug: string } | null };
type GalleryGridProps = { photos: Item[]; filters: Filter[] };

/** Photo wall with category buttons and a full-screen view. The category is kept in the address (?show=...). */
export function GalleryGrid(props: GalleryGridProps) {
  return (
    <Suspense fallback={<Wall photos={props.photos} />}>
      <Filtered {...props} />
    </Suspense>
  );
}

function Filtered({ photos, filters }: GalleryGridProps) {
  const wanted = useSearchParams().get("show");
  const active = filters.find(({ slug }) => slug === wanted);
  const choose = (slug: string | null) => window.history.replaceState(null, "", slug ? `?show=${slug}` : window.location.pathname);
  return (
    <>
      {filters.length > 1 && (
        <div role="group" aria-label="Filter photos" className="mb-10 flex flex-wrap gap-x-7 gap-y-1">
          {[{ slug: null, name: "All" }, ...filters].map(({ slug, name }) => (
            <button
              key={slug ?? "all"}
              type="button"
              aria-pressed={slug === (active?.slug ?? null)}
              onClick={() => choose(slug)}
              className="min-h-11 cursor-pointer border-b-2 border-transparent font-medium transition-colors hover:border-espresso-500 aria-pressed:border-white"
            >
              {name}
            </button>
          ))}
        </div>
      )}
      <Wall key={active?.slug} photos={active ? photos.filter((photo) => photo.category?.slug === active.slug) : photos} />
    </>
  );
}

function Wall({ photos }: { photos: Item[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const photo = index === null ? null : photos[index];

  const open = (i: number) => {
    setIndex(i);
    openDialog(dialog.current);
    window.dispatchEvent(new CustomEvent("site-menu", { detail: true })); // holds smooth scrolling still
  };
  const move = (step: number) => setIndex((current) => (current === null ? null : (current + step + photos.length) % photos.length));
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") move(1);
    if (event.key === "ArrowLeft") move(-1);
  };
  const control = "grid size-12 shrink-0 cursor-pointer place-items-center transition-colors hover:bg-espresso-800";

  return (
    <>
      <ul className="columns-1 gap-4 sm:columns-2 sm:gap-6 lg:columns-3">
        {photos.map((item, i) => (
          <li key={item.id} className="mb-4 break-inside-avoid sm:mb-6">
            <button type="button" onClick={() => open(i)} className="group relative block w-full cursor-zoom-in overflow-hidden bg-espresso-800">
              <Image
                src={item.src}
                alt={item.alt || item.caption || "Photo from Coffee Corner"}
                width={item.width}
                height={item.height}
                sizes="(min-width: 1024px) 31vw, (min-width: 640px) 46vw, 92vw"
                className="h-auto w-full transition-transform duration-700 ease-pour group-hover:scale-[1.04]"
              />
              <span className="sr-only">, open larger</span>
            </button>
          </li>
        ))}
      </ul>
      <dialog
        ref={dialog}
        aria-label="Photo viewer"
        onKeyDown={onKeyDown}
        onClose={() => {
          setIndex(null);
          window.dispatchEvent(new CustomEvent("site-menu", { detail: false }));
        }}
        className="menu-dialog m-0 h-dvh max-h-none w-screen max-w-none bg-espresso-950 text-white backdrop:bg-espresso-950"
      >
        {photo && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between py-2 pr-2 pl-5">
              <p role="status">
                {index! + 1} of {photos.length}
              </p>
              <button type="button" onClick={() => dialog.current?.close()} className={control}>
                <X aria-hidden="true" />
                <span className="sr-only">Close</span>
              </button>
            </div>
            <div className="relative min-h-0 flex-1">
              <Image key={photo.id} src={photo.src} alt={photo.alt || photo.caption || "Photo from Coffee Corner"} fill sizes="100vw" className="object-contain" />
            </div>
            <div className="flex items-center justify-between gap-4 p-2">
              <button type="button" onClick={() => move(-1)} disabled={photos.length < 2} className={control}>
                <ChevronLeft aria-hidden="true" />
                <span className="sr-only">Previous photo</span>
              </button>
              <p className="text-center text-[0.9375rem]">{photo.caption}</p>
              <button type="button" onClick={() => move(1)} disabled={photos.length < 2} className={control}>
                <ChevronRight aria-hidden="true" />
                <span className="sr-only">Next photo</span>
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
