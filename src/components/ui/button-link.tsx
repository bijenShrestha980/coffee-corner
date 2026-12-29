import Link from "next/link";
import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";
import { ButtonFace, buttonClasses, type ButtonTone } from "./button";

type ButtonLinkProps = ComponentProps<typeof Link> & { tone?: ButtonTone };

/** Primary action that leads to another page. */
export function ButtonLink({ tone = "light", className, children, ...props }: ButtonLinkProps) {
  return (
    <Link {...props} className={cn(buttonClasses(tone), className)}>
      <ButtonFace tone={tone} />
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
