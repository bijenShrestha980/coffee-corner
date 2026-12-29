"use client";

import Lenis from "lenis";
import { useEffect } from "react";

/** Smooth wheel scrolling. Not started when the visitor prefers reduced motion. */
export function SmoothScroll() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lenis: Lenis | undefined;

    const sync = () => {
      lenis?.destroy();
      lenis = reduced.matches ? undefined : new Lenis({ autoRaf: true, anchors: { offset: -96 }, lerp: 0.12 });
    };
    // An open modal dialog must not let the page scroll behind it.
    const onMenu = (event: Event) => {
      if ((event as CustomEvent<boolean>).detail) lenis?.stop();
      else lenis?.start();
    };

    sync();
    reduced.addEventListener("change", sync);
    window.addEventListener("site-menu", onMenu);
    return () => {
      reduced.removeEventListener("change", sync);
      window.removeEventListener("site-menu", onMenu);
      lenis?.destroy();
    };
  }, []);

  return null;
}
