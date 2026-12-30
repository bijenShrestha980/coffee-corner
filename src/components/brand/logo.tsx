import Image from "next/image";

import { cn } from "@/lib/cn";

const SIZES = { horizontal: [1006, 242], vertical: [1098, 575], icon: [366, 335] } as const;

/** A logo uploaded in the settings. */
export type CustomLogo = { src: string; alt: string; width: number; height: number };

type LogoProps = {
  lockup?: keyof typeof SIZES;
  /** White version, for espresso and caramel grounds. */
  reversed?: boolean;
  /** Replaces the Coffee Corner files, at its own proportions. */
  custom?: CustomLogo | null;
  className?: string;
  priority?: boolean;
};

export function Logo({ lockup = "horizontal", reversed = false, custom, className, priority = false }: LogoProps) {
  if (custom) {
    return <Image src={custom.src} alt={custom.alt || "Home"} width={custom.width} height={custom.height} sizes="14rem" preload={priority} className={cn("h-auto object-contain object-left", lockup === "vertical" ? "max-h-40" : "max-h-16", className)} />;
  }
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
