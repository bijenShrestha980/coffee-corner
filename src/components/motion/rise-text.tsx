import type { CSSProperties } from "react";

/** Splits a headline into words that rise into place on load. Reads as one plain sentence to assistive tech. */
export function RiseText({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(" ").map((word, i) => (
          <span key={`${word}-${i}`}>
            <span
              className="rise-word -mb-[0.22em] inline-block overflow-clip pb-[0.22em] align-bottom"
              style={{ "--i": i } as CSSProperties}
            >
              <span className="inline-block">{word}</span>
            </span>{" "}
          </span>
        ))}
      </span>
    </>
  );
}
