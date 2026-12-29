import Link from "next/link";
import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

type ButtonLinkProps = ComponentProps<typeof Link> & { tone?: "light" | "dark" };

/** Primary action. The slanted edge is the angle of the cut in the logo; it straightens on hover. */
export function ButtonLink({ tone = "light", className, children, ...props }: ButtonLinkProps) {
  return (
    <Link
      {...props}
      className={cn(
        "group relative isolate inline-flex min-h-12 items-center py-3.5 pr-9 pl-7 font-semibold",
        tone === "light" ? "text-espresso outline-white" : "text-white outline-espresso",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 -z-10 transition-[clip-path,background-color] duration-300 ease-pour",
          "[clip-path:polygon(0_0,100%_0,calc(100%-14px)_100%,0_100%)]",
          "group-hover:[clip-path:polygon(0_0,100%_0,100%_100%,0_100%)] group-active:[clip-path:polygon(0_0,100%_0,100%_100%,0_100%)]",
          tone === "light" ? "bg-white group-hover:bg-caramel-100" : "bg-espresso group-hover:bg-espresso-800",
        )}
      />
      {children}
    </Link>
  );
}

/** Secondary action, always beside a ButtonLink. */
export function TextLink({ className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      className={cn(
        "inline-flex min-h-12 items-center underline decoration-1 underline-offset-[0.35em] transition-[text-underline-offset,text-decoration-thickness] duration-200 hover:decoration-2 hover:underline-offset-[0.5em]",
        className,
      )}
    />
  );
}
