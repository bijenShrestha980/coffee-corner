import Image from "next/image";

import { cn } from "@/lib/cn";

const SIZES = { horizontal: [1006, 242], vertical: [1098, 575], icon: [366, 335] } as const;

type LogoProps = {
  lockup?: keyof typeof SIZES;
  /** White version, for espresso and caramel grounds. */
  reversed?: boolean;
  className?: string;
  priority?: boolean;
};

export function Logo({ lockup = "horizontal", reversed = false, className, priority = false }: LogoProps) {
  const [width, height] = SIZES[lockup];
  return (
    <Image
      src={`/brand/logo-${lockup}${reversed ? "-reversed" : ""}.svg`}
      alt="Coffee Corner, café and barista school"
      width={width}
      height={height}
      preload={priority}
      unoptimized
      className={cn("h-auto", className)}
    />
  );
}
