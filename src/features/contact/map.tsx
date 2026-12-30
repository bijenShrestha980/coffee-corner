"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

/** Google's map loads only when asked for: it is heavy, and it tells Google about the visitor. */
export function LocationMap({ query, address }: { query: string; address: string }) {
  const [open, setOpen] = useState(false);
  const search = encodeURIComponent(query);
  return (
    <div className="relative isolate flex min-h-[26rem] items-end overflow-clip bg-caramel-100">
      {open ? (
        <iframe title={`Map showing ${address}`} src={`https://www.google.com/maps?q=${search}&output=embed`} className="absolute inset-0 size-full border-0" referrerPolicy="no-referrer-when-downgrade" />
      ) : (
        <>
          <div aria-hidden="true" className="contours absolute inset-0 -z-10 text-caramel-200" />
          <div className="gutter pb-12">
            <h2 className="max-w-[14em] text-title">{address}</h2>
            <p className="mt-2 max-w-[44ch]">The map comes from Google and loads when you press the button.</p>
            <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-2">
              <Button onClick={() => setOpen(true)}>Show the map</Button>
              <a href={`https://www.google.com/maps/search/?api=1&query=${search}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center underline underline-offset-4 hover:decoration-2">
                Open in Google Maps
              </a>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
