"use client";

import { Heart, Leaf, Milk, PenLine, RotateCcw } from "lucide-react";
import { type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/cn";

import type { HomeContent } from "../types";
import { drawThrough, heart, MAX_POURS, type Pour, pourStep, rosetta, type Step, type Tone } from "./marbling";

const colours: Record<Tone, string> = { milk: "#ffffff", crema: "#9e734d", roast: "#845228" };
const SIZE = 900;
const DEMO_MS = 3800;
type Tool = "pour" | "etch";

/** A cup the visitor can pour into. The two example buttons give the same result without a pointer. */
export function LatteStudio({ content }: { content: HomeContent["studio"] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pours = useRef<Pour[]>([]);
  const poured = useRef(0);
  const frame = useRef(0);
  const hand = useRef<{ x: number; y: number; lastX: number; lastY: number } | null>(null);
  const [tool, setTool] = useState<Tool>("pour");
  const [full, setFull] = useState(false);

  const paint = useCallback(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    context.fillStyle = colours.roast;
    context.fillRect(0, 0, SIZE, SIZE);
    for (const pour of pours.current) {
      context.beginPath();
      for (let i = 0; i < pour.points.length; i += 2) {
        context.lineTo((pour.points[i]! + 1) * (SIZE / 2), (pour.points[i + 1]! + 1) * (SIZE / 2));
      }
      context.closePath();
      context.fillStyle = colours[pour.tone];
      context.fill();
    }
  }, []);

  const stop = () => cancelAnimationFrame(frame.current);

  const clear = useCallback(() => {
    stop();
    pours.current = [];
    poured.current = 0;
    setFull(false);
    paint();
  }, [paint]);

  /** Plays an example at a barista's pace, or shows the finished cup with reduced motion. */
  const play = useCallback(
    (steps: Step[]) => {
      clear();
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        pours.current = steps.reduce((state, step) => step(state), pours.current);
        paint();
        return;
      }
      let index = 0;
      let start = 0;
      const tick = (now: number) => {
        start ||= now;
        // Timed by the clock, so a slow device skips frames and still finishes on time.
        const due = Math.min(steps.length, Math.ceil(((now - start) / DEMO_MS) * steps.length));
        for (; index < due; index++) pours.current = steps[index]!(pours.current);
        paint();
        if (index < steps.length) frame.current = requestAnimationFrame(tick);
      };
      frame.current = requestAnimationFrame(tick);
    },
    [clear, paint],
  );

  // Pour one rosetta the first time the cup comes into view.
  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    paint();
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        if (pours.current.length === 0) play(rosetta());
      },
      { threshold: 0.55 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [paint, play]);

  const locate = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      y: ((event.clientY - bounds.top) / bounds.height) * 2 - 1,
    };
  };

  const pourWhileHeld = () => {
    let last = 0;
    const tick = (now: number) => {
      const current = hand.current;
      if (!current) return;
      if (now - last > 45) {
        last = now;
        if (poured.current >= MAX_POURS / 2) {
          setFull(true);
          hand.current = null;
          return;
        }
        // Holding still grows a solid dot; moving lays down a new leaf.
        const moved = Math.hypot(current.x - current.lastX, current.y - current.lastY);
        const step = pourStep(current.x, current.y, moved > 0.05 ? 0.1 : 0.06, moved > 0.05 ? poured.current : 1);
        pours.current = step(pours.current);
        poured.current += 1;
        current.lastX = current.x;
        current.lastY = current.y;
        paint();
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  const onDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    stop();
    const { x, y } = locate(event);
    hand.current = { x, y, lastX: x, lastY: y };
    if (tool === "pour" && !full) pourWhileHeld();
  };

  const onMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const current = hand.current;
    if (!current) return;
    const { x, y } = locate(event);
    if (tool === "etch") {
      const distance = Math.hypot(x - current.x, y - current.y);
      const steps = Math.min(12, Math.ceil(distance / 0.03));
      for (let i = 0; i < steps; i++) {
        const dx = (x - current.x) / steps;
        const dy = (y - current.y) / steps;
        pours.current = drawThrough(pours.current, current.x + dx * i, current.y + dy * i, dx, dy, 0.045);
      }
      if (steps) paint();
    }
    current.x = x;
    current.y = y;
  };

  const onUp = () => {
    hand.current = null;
  };

  return (
    <section className="gutter section relative isolate overflow-clip bg-espresso text-white" data-studio="">
      <div aria-hidden="true" className="contours parallax absolute -inset-y-[12%] inset-x-0 -z-10 text-espresso-800" />
      <div className="grid items-center gap-x-[6vw] gap-y-9 lg:grid-cols-[1fr_1.1fr] lg:grid-rows-[auto_auto]">
        <div className="lg:self-end">
          <h2 className="reveal-heading max-w-[9em] text-display">{content.title}</h2>
          <p className="mt-7 max-w-[44ch] text-lead text-caramel-100">{content.body}</p>
        </div>

        <div className="relative mx-auto aspect-square w-full max-w-[38rem] lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <svg viewBox="0 0 600 600" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
            <circle cx="314" cy="322" r="286" className="fill-espresso-950" />
            <circle cx="300" cy="300" r="286" className="fill-caramel-100" />
            <circle cx="300" cy="300" r="244" className="fill-caramel-200" />
            <path d="M478 402L548 442Q572 456 584 435Q596 414 572 400L502 360Z" className="fill-white" />
            <path d="M486 390L560 432Q578 442 587 428Q584 456 548 442L478 402Z" className="fill-caramel-300" />
            <circle cx="300" cy="300" r="224" className="fill-white" />
            <circle cx="300" cy="300" r="205" className="fill-espresso-700" />
          </svg>
          <canvas
            ref={canvas}
            width={SIZE}
            height={SIZE}
            role="img"
            aria-label="A cup of coffee from above, with latte art"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className={cn("absolute inset-[16.6%] size-[66.8%] touch-none rounded-full", tool === "pour" ? "cursor-cell" : "cursor-crosshair")}
          />
          {/* Shadow of the rim on the coffee */}
          <div className="pointer-events-none absolute inset-[16.6%] rounded-full shadow-[inset_0.6rem_0.9rem_1.6rem_rgb(67_27_22/0.55),inset_-0.2rem_-0.3rem_0.8rem_rgb(67_27_22/0.35)]" />
        </div>

        <div className="lg:self-start">
          <fieldset>
            <legend className="sr-only">Tool</legend>
            <div className="inline-flex border border-caramel-200">
              <ToolOption value="pour" current={tool} onSelect={setTool} icon={<Milk aria-hidden="true" className="size-5" />}>
                Pour milk
              </ToolOption>
              <ToolOption value="etch" current={tool} onSelect={setTool} icon={<PenLine aria-hidden="true" className="size-5" />}>
                Draw through it
              </ToolOption>
            </div>
          </fieldset>

          <div className="mt-5 flex flex-wrap gap-x-7">
            <Action onClick={() => play(rosetta())} icon={<Leaf aria-hidden="true" className="size-5" />}>
              Show a rosetta
            </Action>
            <Action onClick={() => play(heart())} icon={<Heart aria-hidden="true" className="size-5" />}>
              Show a heart
            </Action>
            <Action onClick={clear} icon={<RotateCcw aria-hidden="true" className="size-5" />}>
              Empty the cup
            </Action>
          </div>
          <p aria-live="polite" className="mt-3 min-h-7 text-caramel-200">
            {full && "The cup is full. Empty it to pour another."}
          </p>
        </div>
      </div>
    </section>
  );
}

function ToolOption({
  value,
  current,
  onSelect,
  icon,
  children,
}: {
  value: Tool;
  current: Tool;
  onSelect: (tool: Tool) => void;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-2 px-3.5 font-semibold whitespace-nowrap sm:px-5 transition-colors has-checked:bg-white has-checked:text-espresso has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-white">
      <input type="radio" name="latte-tool" value={value} checked={current === value} onChange={() => onSelect(value)} className="sr-only" />
      {icon}
      {children}
    </label>
  );
}

function Action({ onClick, icon, children }: { onClick: () => void; icon: ReactNode; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex min-h-12 items-center gap-2.5 underline-offset-[0.35em] hover:underline">
      {icon}
      {children}
    </button>
  );
}
