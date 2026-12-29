import { type MotionValue, useTransform } from "motion/react";
import * as m from "motion/react-m";
import { useId } from "react";

/** The portafilter locks in, two streams fall and the glass fills. */
export function EspressoScene({ progress, className }: { progress: MotionValue<number>; className?: string }) {
  const glass = useId();
  const lift = useTransform(progress, [0, 0.2], [64, 0]);
  const turn = useTransform(progress, [0.12, 0.26], [-7, 0]);
  const stream = useTransform(progress, [0.28, 0.42], [0, 1]);
  const streamOpacity = useTransform(progress, [0.27, 0.29, 0.93, 0.98], [0, 1, 1, 0]);
  const level = useTransform(progress, [0.4, 0.95], [142, 0]);

  return (
    <svg viewBox="0 0 480 560" className={className} aria-hidden="true">
      <path d="M130 0H350V62H130Z" className="fill-espresso-800" />
      <path d="M270 0H350V62H270Z" className="fill-espresso" />
      <path d="M116 62H364V98H116Z" className="fill-espresso" />

      <m.g style={{ y: lift, rotate: turn, transformOrigin: "240px 120px", transformBox: "view-box" }}>
        <path d="M326 112L446 122Q466 124 466 141Q466 158 446 157L326 144Z" className="fill-espresso" />
        <path d="M326 112L446 122Q458 123 463 131L326 122Z" className="fill-espresso-700" />
        <path d="M142 98H338V118H142Z" className="fill-white" />
        <path d="M152 118H328L314 166H166Z" className="fill-caramel-100" />
        <path d="M262 118H328L314 166H258Z" className="fill-caramel-300" />
        <path d="M226 166H254V178L292 196V214H268V204L240 190L212 204V214H188V196L226 178Z" className="fill-caramel-200" />
      </m.g>

      <path d="M146 312H334L316 504H164Z" className="fill-caramel-800" />
      <m.g style={{ opacity: streamOpacity }} className="fill-none stroke-espresso stroke-[8]">
        <m.path d="M200 214V476" pathLength={1} style={{ pathLength: stream }} />
        <m.path d="M280 214V476" pathLength={1} style={{ pathLength: stream }} />
      </m.g>

      <clipPath id={glass}>
        <path d="M156 326H324L308 494H172Z" />
      </clipPath>
      <g clipPath={`url(#${glass})`}>
        <m.g style={{ y: level }}>
          <path d="M140 352H340V520H140Z" className="fill-espresso" />
          <path d="M270 352H340V520H270Z" className="fill-espresso-800" />
          <path d="M140 352H340V374H140Z" className="fill-caramel-300" />
        </m.g>
      </g>
      <path d="M146 312H334L316 504H164Z" className="fill-none stroke-white stroke-[6]" strokeLinejoin="round" />
      <path d="M168 330L180 470" className="fill-none stroke-white/70 stroke-[6]" strokeLinecap="round" />
      <path d="M70 512H410V532H70Z" className="fill-espresso" />
    </svg>
  );
}
