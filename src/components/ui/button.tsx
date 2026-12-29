import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

/** "light" is for dark grounds, "dark" for light ones. */
export type ButtonTone = "light" | "dark";

export const buttonClasses = (tone: ButtonTone) =>
  cn(
    "group relative isolate inline-flex min-h-12 items-center py-3.5 pr-9 pl-7 font-semibold",
    tone === "light" ? "text-espresso outline-white" : "text-white outline-espresso",
  );

/** The slanted edge is the angle of the cut in the logo. It straightens on hover. */
export function ButtonFace({ tone }: { tone: ButtonTone }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute inset-0 -z-10 transition-[clip-path,background-color] duration-300 ease-pour",
        "[clip-path:polygon(0_0,100%_0,calc(100%-14px)_100%,0_100%)]",
        "group-hover:[clip-path:polygon(0_0,100%_0,100%_100%,0_100%)] group-active:[clip-path:polygon(0_0,100%_0,100%_100%,0_100%)]",
        tone === "light" ? "bg-white group-hover:bg-caramel-100" : "bg-espresso group-hover:bg-espresso-800",
      )}
    />
  );
}

export function Button({ tone = "dark", className, children, ...props }: ComponentProps<"button"> & { tone?: ButtonTone }) {
  return (
    <button type="button" {...props} className={cn(buttonClasses(tone), "cursor-pointer disabled:cursor-progress disabled:opacity-60", className)}>
      <ButtonFace tone={tone} />
      {children}
    </button>
  );
}
