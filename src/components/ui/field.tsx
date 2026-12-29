import { type ComponentProps, type ReactNode, useId } from "react";

import { cn } from "@/lib/cn";

type TextFieldProps = Omit<ComponentProps<"input">, "id"> & { label: string; hint?: string; trailing?: ReactNode };

export function TextField({ label, hint, trailing, className, ...props }: TextFieldProps) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-0.5 text-[0.9375rem] text-espresso-700">
          {hint}
        </p>
      )}
      <div className="relative mt-2">
        <input
          {...props}
          id={id}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={cn(
            "block min-h-12 w-full border border-espresso-500 bg-white px-4 text-espresso transition-colors hover:border-espresso focus:border-espresso focus:outline-2 focus:-outline-offset-1 focus:outline-espresso",
            Boolean(trailing) && "pr-20",
          )}
        />
        {trailing}
      </div>
    </div>
  );
}

const tones = { danger: "border-danger text-danger", success: "border-success text-success" };

/** Result of a form. Errors are announced at once by screen readers. */
export function Notice({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  return (
    <p role={tone === "danger" ? "alert" : "status"} className={cn("border-l-4 py-1 pl-4 font-medium", tones[tone])}>
      {children}
    </p>
  );
}
