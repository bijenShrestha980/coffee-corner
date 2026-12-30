import { type ComponentProps, type ReactNode, useId } from "react";

import { cn } from "@/lib/cn";

type FieldProps = { label: string; hint?: string; error?: string; className?: string };

const controlClasses =
  "block min-h-12 w-full border border-espresso-500 bg-white px-4 text-espresso transition-colors hover:border-espresso focus:border-espresso focus:outline-2 focus:-outline-offset-1 focus:outline-espresso aria-invalid:border-danger aria-invalid:outline-danger";

/** Connects a control to its label, hint and error, so screen readers read all three. */
function useFieldIds({ hint, error }: Pick<FieldProps, "hint" | "error">) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return { id, control: { id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined } };
}

function FieldFrame({ id, label, hint, error, className, children, required }: FieldProps & { id: string; children: ReactNode; required?: boolean }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block font-medium">
        {label}
        {!required && <span className="font-normal text-espresso-600"> (optional)</span>}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-0.5 text-[0.9375rem] text-espresso-700">
          {hint}
        </p>
      )}
      <div className="relative mt-2">{children}</div>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

export function FieldError({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-2 text-[0.9375rem] font-medium text-danger">
      {children}
    </p>
  );
}

export function TextField({ label, hint, error, trailing, className, ...props }: Omit<ComponentProps<"input">, "id"> & FieldProps & { trailing?: ReactNode }) {
  const { id, control } = useFieldIds({ hint, error });
  return (
    <FieldFrame {...{ id, label, hint, error, className, required: props.required }}>
      <input {...props} {...control} className={cn(controlClasses, Boolean(trailing) && "pr-20")} />
      {trailing}
    </FieldFrame>
  );
}

export function TextArea({ label, hint, error, className, ...props }: Omit<ComponentProps<"textarea">, "id"> & FieldProps) {
  const { id, control } = useFieldIds({ hint, error });
  return (
    <FieldFrame {...{ id, label, hint, error, className, required: props.required }}>
      <textarea rows={6} {...props} {...control} className={cn(controlClasses, "py-3")} />
    </FieldFrame>
  );
}

export function SelectField({ label, hint, error, className, children, ...props }: Omit<ComponentProps<"select">, "id"> & FieldProps) {
  const { id, control } = useFieldIds({ hint, error });
  return (
    <FieldFrame {...{ id, label, hint, error, className, required: props.required }}>
      <select {...props} {...control} className={controlClasses}>
        {children}
      </select>
    </FieldFrame>
  );
}

export function Checkbox({ children, hint, error, ...props }: Omit<ComponentProps<"input">, "id" | "type"> & { hint?: string; error?: string }) {
  const { id, control } = useFieldIds({ hint, error });
  return (
    <div>
      <div className="flex gap-3">
        <input type="checkbox" {...props} {...control} className="mt-1 size-5 shrink-0 accent-espresso" />
        <div>
          <label htmlFor={id}>{children}</label>
          {hint && (
            <p id={`${id}-hint`} className="text-[0.9375rem] text-espresso-700">
              {hint}
            </p>
          )}
        </div>
      </div>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

const tones = { danger: "border-danger text-danger", success: "border-success text-success" };

/** Result of a form. Errors are announced at once by screen readers. */
export function Notice({ tone, children, ...props }: { tone: keyof typeof tones; children: ReactNode } & Pick<ComponentProps<"p">, "ref" | "tabIndex">) {
  return (
    <p {...props} role={tone === "danger" ? "alert" : "status"} className={cn("border-l-4 py-1 pl-4 font-medium", tones[tone])}>
      {children}
    </p>
  );
}
