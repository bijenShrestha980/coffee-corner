"use client";

import { animate, useInView } from "motion/react";
import { useEffect, useRef } from "react";

const format = new Intl.NumberFormat("en");

/** Counts up once when it scrolls into view. The server renders the final number. */
export function Counter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });

  useEffect(() => {
    const node = ref.current;
    if (!inView || !node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const controls = animate(0, value, {
      duration: 1.4,
      ease: [0.2, 0.7, 0.2, 1],
      onUpdate: (latest) => {
        node.textContent = format.format(Math.round(latest));
      },
    });
    return () => {
      controls.stop();
      node.textContent = format.format(value);
    };
  }, [inView, value]);

  return (
    <>
      <span className="sr-only">{format.format(value)}</span>
      <span ref={ref} aria-hidden="true" className="tabular-nums">
        {format.format(value)}
      </span>
    </>
  );
}
