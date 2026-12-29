import { useId } from "react";

import { BEAN_BODY, BEAN_ELLIPSE, BEAN_VIEWBOX } from "./bean-paths";

type BeanProps = {
  className?: string;
  /** Tailwind fill classes. */
  bodyClassName?: string;
  cutClassName?: string;
  /** Fill the cut from the top when the page loads. */
  pour?: boolean;
};

export function Bean({ className, bodyClassName = "fill-caramel", cutClassName, pour = false }: BeanProps) {
  const clip = useId();
  return (
    <svg viewBox={`0 0 ${BEAN_VIEWBOX.width} ${BEAN_VIEWBOX.height}`} className={className} aria-hidden="true">
      {cutClassName && (
        <>
          <clipPath id={clip}>
            <rect className={pour ? "pour" : undefined} width={BEAN_VIEWBOX.width} height={BEAN_VIEWBOX.height} />
          </clipPath>
          <ellipse {...BEAN_ELLIPSE} rx={102} ry={165} clipPath={`url(#${clip})`} className={cutClassName} />
        </>
      )}
      <path d={BEAN_BODY} className={bodyClassName} />
    </svg>
  );
}
