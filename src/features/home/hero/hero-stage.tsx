"use client";

import { Pause, Play } from "lucide-react";
import dynamic from "next/dynamic";
import { type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from "react";

import { Bean } from "@/components/brand/bean";
import { cn } from "@/lib/cn";

import type { DragState } from "./bean-scene";

const BeanScene = dynamic(() => import("./bean-scene"), { ssr: false });

/** The flat pour animation ends at 2.15s; the 3D scene takes over after that, from the same position. */
const HANDOVER_MS = 2300;

function canRender3d() {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (nav.connection?.saveData || (nav.deviceMemory ?? 8) < 4 || (nav.hardwareConcurrency ?? 8) < 4) return false;
  return Boolean(document.createElement("canvas").getContext("webgl2"));
}

export function HeroStage() {
  const stage = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<DragState>({ active: false, moved: 0 });
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(true);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (canRender3d()) setEnabled(true);
    }, HANDOVER_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!stage.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? true));
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!ready || paused) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { active: true, moved: 0 };
  };
  const moveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current.active) drag.current.moved += event.movementX;
  };
  const endDrag = () => {
    drag.current = { active: false, moved: 0 };
  };

  return (
    <div ref={stage} data-scene={ready ? "3d" : "flat"} className="absolute inset-0 -z-10">
      <div aria-hidden="true" className="contours absolute inset-0 text-espresso-800" />
      <div
        ref={box}
        aria-hidden="true"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className={cn(
          "absolute top-[12%] -right-[20%] aspect-[220/347] h-[43%] rotate-[9deg] touch-pan-y select-none sm:-right-[6%] sm:h-[56%] lg:top-[4%] lg:-right-[1%] lg:h-[136%]",
          ready && !paused && "cursor-grab active:cursor-grabbing",
        )}
      >
        <Bean pour cutClassName="fill-white" className={cn("size-full transition-opacity duration-500", ready && "opacity-0")} />
      </div>
      {enabled && (
        <div
          aria-hidden="true"
          className={cn("pointer-events-none absolute inset-0 transition-opacity duration-300", ready ? "opacity-100" : "opacity-0")}
        >
          <BeanScene running={visible && !paused} box={box} drag={drag} onReady={() => setReady(true)} />
        </div>
      )}
      {ready && (
        <button
          type="button"
          onClick={() => setPaused((value) => !value)}
          className="absolute right-[max(5vw,1.25rem)] bottom-6 grid size-11 place-items-center rounded-full bg-espresso text-white transition-colors hover:bg-espresso-700"
        >
          {paused ? <Play aria-hidden="true" className="size-4 fill-current" /> : <Pause aria-hidden="true" className="size-4 fill-current" />}
          <span className="sr-only">{paused ? "Play the coffee bean animation" : "Pause the coffee bean animation"}</span>
        </button>
      )}
    </div>
  );
}
