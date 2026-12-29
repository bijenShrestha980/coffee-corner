import { type MotionValue, useTransform } from "motion/react";
import * as m from "motion/react-m";
import { useId } from "react";

const bubbles = [
  [170, 300, 15],
  [206, 288, 10],
  [236, 304, 18],
  [276, 290, 12],
  [306, 304, 14],
  [330, 290, 8],
] as const;

/** A cutaway pitcher: the wand goes in, milk swirls and rises, and the bubbles tighten into gloss. */
export function MilkScene({ progress, className }: { progress: MotionValue<number>; className?: string }) {
  const inside = useId();
  const wand = useTransform(progress, [0, 0.18], [-190, 0]);
  const rise = useTransform(progress, [0.2, 0.9], [96, 0]);
  const swirl = useTransform(progress, [0.2, 0.85], [0, 1]);
  const bubble = useTransform(progress, [0.2, 0.4, 0.92], [0, 1, 0]);
  const gloss = useTransform(progress, [0.8, 1], [0, 1]);

  return (
    <svg viewBox="0 0 480 560" className={className} aria-hidden="true">
      <path d="M350 232C452 222 452 432 344 420" className="fill-none stroke-caramel-200 stroke-[26]" />
      <path d="M124 196L70 158L140 172H362L378 492Q380 520 350 520H132Q102 520 104 492Z" className="fill-caramel-100" />
      <path d="M300 172H362L378 492Q380 520 350 520H290Z" className="fill-caramel-300" />

      <clipPath id={inside}>
        <path d="M146 204H342L354 480Q355 496 338 496H144Q127 496 128 480Z" />
      </clipPath>
      <g clipPath={`url(#${inside})`}>
        <path d="M120 190H360V500H120Z" className="fill-espresso-800" />
        <m.g style={{ y: rise }}>
          <path d="M110 300Q176 288 240 300T370 300V640H110Z" className="fill-white" />
          <m.path
            d="M190 440C150 380 310 340 312 404C314 456 214 452 226 410C234 384 276 392 268 414"
            pathLength={1}
            style={{ pathLength: swirl }}
            className="fill-none stroke-caramel-200 stroke-[12]"
            strokeLinecap="round"
          />
          {bubbles.map(([cx, cy, r]) => (
            <m.circle
              key={cx}
              cx={cx}
              cy={cy}
              r={r}
              style={{ scale: bubble, transformOrigin: `${cx}px ${cy}px`, transformBox: "view-box" }}
              className="fill-white stroke-caramel-300 stroke-[4]"
            />
          ))}
          <m.path
            d="M168 322Q214 312 262 322"
            style={{ opacity: gloss }}
            className="fill-none stroke-caramel-200 stroke-[8]"
            strokeLinecap="round"
          />
        </m.g>
      </g>

      <m.g style={{ y: wand }}>
        <path d="M330 -200V60C330 150 288 190 268 356" className="fill-none stroke-espresso stroke-[20]" />
        <path d="M325 -200V60C325 148 283 188 263 356" className="fill-none stroke-espresso-400 stroke-[5]" />
        <path d="M255 350L281 353L278 378L256 375Z" className="fill-espresso" />
      </m.g>
    </svg>
  );
}
