import { type MotionValue, useTransform } from "motion/react";
import * as m from "motion/react-m";

const leaves = [0, 1, 2, 3, 4] as const;

/** The cup from above. The leaves of a rosetta open one by one, then the pour draws through them. */
export function LatteScene({ progress, className }: { progress: MotionValue<number>; className?: string }) {
  const rotate = useTransform(progress, [0, 1], [-34, -8]);
  const heart = useTransform(progress, [0.64, 0.8], [0, 1]);
  const stem = useTransform(progress, [0.8, 1], [0, 1]);

  return (
    <svg viewBox="0 0 560 560" className={className} aria-hidden="true">
      <circle cx="296" cy="300" r="250" className="fill-espresso-800" />
      <circle cx="280" cy="280" r="250" className="fill-caramel-100" />
      <circle cx="280" cy="280" r="206" className="fill-caramel-200" />
      <m.g style={{ rotate, transformOrigin: "280px 280px", transformBox: "view-box" }}>
        <path d="M440 258H524Q546 258 546 280Q546 302 524 302H440Z" className="fill-white" />
        <path d="M440 284H545Q544 302 524 302H440Z" className="fill-caramel-300" />
        <circle cx="280" cy="280" r="184" className="fill-white" />
        <circle cx="280" cy="280" r="164" className="fill-espresso" />
        <circle cx="280" cy="280" r="154" className="fill-caramel-700" />
        {leaves.map((i) => (
          <Leaf key={i} index={i} progress={progress} />
        ))}
        <m.path
          d="M280 252C262 214 212 212 212 176C212 146 254 136 280 164C306 136 348 146 348 176C348 212 298 214 280 252Z"
          style={{ scale: heart, transformOrigin: "280px 190px", transformBox: "view-box" }}
          className="fill-white"
        />
        <m.path
          d="M280 146V418"
          pathLength={1}
          style={{ pathLength: stem }}
          className="fill-none stroke-caramel-700 stroke-[7]"
        />
      </m.g>
    </svg>
  );
}

function Leaf({ index, progress }: { index: number; progress: MotionValue<number> }) {
  const start = 0.1 + index * 0.1;
  const scale = useTransform(progress, [start, start + 0.16], [0, 1]);
  const width = 62 + index * 13 - Math.max(0, index - 2) * 22;
  const y = 392 - index * 33;
  return (
    <m.path
      d={`M${280 - width} ${y - 34}Q${280 - width * 0.72} ${y + 8} 280 ${y + 18}Q${280 + width * 0.72} ${y + 8} ${280 + width} ${y - 34}`}
      style={{ scale, transformOrigin: `280px ${y}px`, transformBox: "view-box" }}
      className="fill-none stroke-white stroke-[15]"
      strokeLinecap="round"
    />
  );
}
