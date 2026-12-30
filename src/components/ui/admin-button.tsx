import Link from "next/link";
import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

const looks = {
  primary: "bg-espresso text-white hover:bg-espresso-800",
  plain: "border border-espresso-400 bg-white hover:border-espresso hover:bg-caramel-100",
  danger: "border border-danger bg-white text-danger hover:bg-danger hover:text-white",
  /** For repeated actions inside a list. */
  quiet: "px-2.5! hover:bg-caramel-100",
};
export type AdminButtonLook = keyof typeof looks;

export const adminButton = (look: AdminButtonLook = "plain") =>
  cn("inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 px-4 text-[0.9375rem] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-55 [&_svg]:size-4.5 [&_svg]:shrink-0", looks[look]);

/** The compact button of the admin. The public site uses the slanted one in button.tsx. */
export function AdminButton({ look, className, ...props }: ComponentProps<"button"> & { look?: AdminButtonLook }) {
  return <button type="button" {...props} className={cn(adminButton(look), className)} />;
}

export function AdminLink({ look, className, ...props }: ComponentProps<typeof Link> & { look?: AdminButtonLook }) {
  return <Link {...props} className={cn(adminButton(look), className)} />;
}
