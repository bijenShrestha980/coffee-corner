import Image, { type ImageProps } from "next/image";

import { cn } from "@/lib/cn";

type BeanImageProps = {
  image?: { src: ImageProps["src"]; alt: string } | null;
  sizes: string;
  className?: string;
};

/** Photograph masked by the brand bean. Without a photograph it stays a flat bean. */
export function BeanImage({ image, sizes, className }: BeanImageProps) {
  return (
    <div className={cn("bean-window relative overflow-hidden bg-caramel-200", className)}>
      {image && (
        <>
          <Image src={image.src} alt={image.alt} fill sizes={sizes} className="parallax scale-125 object-cover" />
          {/* Tints white areas slightly, so the bean keeps its outline on a white page. */}
          <div aria-hidden="true" className="absolute inset-0 bg-caramel-100 mix-blend-multiply" />
        </>
      )}
    </div>
  );
}
