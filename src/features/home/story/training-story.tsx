"use client";

import { domAnimation, LazyMotion, motionValue, type MotionValue, useScroll, useTransform } from "motion/react";
import * as m from "motion/react-m";
import { type ComponentType, useRef } from "react";

import { BEAN_CUT_LINE } from "@/components/brand/bean-paths";

import type { HomeContent, StoryStep } from "../types";
import { EspressoScene } from "./espresso-scene";
import { LatteScene } from "./latte-scene";
import { MilkScene } from "./milk-scene";

const scenes: ComponentType<{ progress: MotionValue<number>; className?: string }>[] = [EspressoScene, MilkScene, LatteScene];
const finished = motionValue(1);

/**
 * Three steps, scrubbed by scroll while the stage stays pinned.
 * With reduced motion the same steps are shown as a plain list with finished drawings.
 */
export function TrainingStory({ content }: { content: HomeContent["story"] }) {
  const section = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });

  return (
    <LazyMotion features={domAnimation} strict>
      <section ref={section} className="relative h-[420svh] bg-caramel text-white motion-reduce:hidden" data-story="scroll">
        <div className="sticky top-0 isolate flex h-svh flex-col overflow-clip pt-24 pb-8 lg:pb-12">
          <svg viewBox="0 0 160 347" aria-hidden="true" className="absolute top-[8%] left-[30%] -z-10 h-[108%] max-lg:top-[16%] max-lg:left-[8%]">
            <m.path
              d={BEAN_CUT_LINE}
              pathLength={1}
              style={{ pathLength: scrollYProgress }}
              className="fill-none stroke-caramel-800 stroke-[20]"
            />
          </svg>
          <h2 className="gutter text-title">{content.title}</h2>
          <div className="gutter grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] gap-y-4 lg:grid-cols-2 lg:grid-rows-1 lg:gap-x-[6vw]">
            <div className="relative min-h-0 lg:order-2">
              {scenes.map((Scene, i) => (
                <PinnedScene key={i} index={i} progress={scrollYProgress} Scene={Scene} />
              ))}
            </div>
            <div className="grid lg:order-1 lg:items-end">
              {content.steps.map((step, i) => (
                <PinnedStep key={step.title} index={i} progress={scrollYProgress} step={step} />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="gutter section hidden bg-caramel text-white motion-reduce:block" data-story="static">
        <h2 className="text-title">{content.title}</h2>
        <ol className="mt-12 grid gap-12 md:grid-cols-3">
          {content.steps.map((step, i) => {
            const Scene = scenes[i];
            return (
              <li key={step.title}>
                {Scene && <Scene progress={finished} className="aspect-square w-full max-w-sm" />}
                <h3 className="mt-6 text-title">{step.title}</h3>
                <p className="mt-2">{step.body}</p>
              </li>
            );
          })}
        </ol>
      </section>
    </LazyMotion>
  );
}

/**
 * Each step owns a third of the scroll and cross-fades into the next.
 * Offsets must stay within 0 to 1 and in order: the browser runs these as native scroll animations.
 */
function useStep(progress: MotionValue<number>, index: number) {
  const start = index / 3;
  const end = (index + 1) / 3;
  const fadeIn = index === 0 ? { at: [0], to: [1] } : { at: [start - 0.02, start + 0.03], to: [0, 1] };
  const fadeOut = index === 2 ? { at: [1], to: [1] } : { at: [end - 0.04, end + 0.01], to: [1, 0] };
  const opacity = useTransform(progress, [...fadeIn.at, ...fadeOut.at], [...fadeIn.to, ...fadeOut.to]);
  return { start, end, opacity };
}

function PinnedScene({ index, progress, Scene }: { index: number; progress: MotionValue<number>; Scene: (typeof scenes)[number] }) {
  const { start, end, opacity } = useStep(progress, index);
  const local = useTransform(progress, [start + 0.01, end - 0.06], [0, 1]);
  return (
    <m.div style={{ opacity }} className="absolute inset-0">
      <Scene progress={local} className="size-full" />
    </m.div>
  );
}

function PinnedStep({ index, progress, step }: { index: number; progress: MotionValue<number>; step: StoryStep }) {
  const { start, end, opacity } = useStep(progress, index);
  const y = useTransform(progress, [start, start + 0.05, end - 0.05, end], [index === 0 ? 0 : 40, 0, 0, index === 2 ? 0 : -40]);
  return (
    <m.div style={{ opacity, y }} className="[grid-area:1/1]">
      <h3 className="text-display">{step.title}</h3>
      <p className="mt-4 max-w-[42ch] text-lead lg:mt-6">{step.body}</p>
    </m.div>
  );
}
