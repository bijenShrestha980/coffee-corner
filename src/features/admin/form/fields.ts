import type { Photo } from "@/features/home/types";

type Base = {
  label: string;
  hint?: string;
  /** Adds "(optional)" to the label. The server decides what is really required. */
  optional?: boolean;
  /** Saves an empty text as null, for settings that have a built-in fallback. */
  nullable?: boolean;
};
export type Option = { value: string; label: string };

/** Describes one control. RecordForm draws forms from these, so every admin form looks and behaves the same. */
export type Field = Base &
  (
    | { kind: "text"; type?: "email" | "tel" | "url" | "time" | "date" | "datetime-local"; max?: number; width?: "short" }
    | { kind: "area"; rows?: number; max?: number }
    | { kind: "rich" }
    | { kind: "number"; min?: number; max?: number }
    | { kind: "switch" }
    /** `empty` adds a first choice that means "none" and is saved as null. */
    | { kind: "select"; options: Option[]; empty?: string }
    /** Any number of the options. */
    | { kind: "choices"; options: Option[]; none?: string }
    /** An image kept as its library id. */
    | { kind: "image" }
    | { kind: "images" }
    /** An image kept as its address and description, for page sections and settings. */
    | { kind: "photo"; sized?: boolean }
    | { kind: "photos"; count: number }
    /** One entry per line. */
    | { kind: "lines"; rows?: number }
    | { kind: "group"; fields: Fields }
    /** `fixed` lists cannot grow or shrink. `count` limits the length. */
    | { kind: "list"; fields: Fields; item: string; count?: number; fixed?: boolean }
  );
export type Fields = Record<string, Field>;
export type Values = Record<string, unknown>;
/** Pictures for "image" and "images" fields, by library id. */
export type Photos = Record<string, Photo>;

export function blankValue(field: Field): unknown {
  switch (field.kind) {
    case "switch":
      return false;
    case "number":
    case "select":
      return field.kind === "select" && field.empty === undefined ? (field.options[0]?.value ?? null) : null;
    case "image":
    case "photo":
      return null;
    case "choices":
    case "images":
    case "photos":
    case "lines":
    case "list":
      return [];
    case "group":
      return blankValues(field.fields);
    default:
      return "";
  }
}

export const blankValues = (fields: Fields): Values => Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, blankValue(field)]));

/** The saved values, with blanks for what is missing. Text boxes cannot hold null, so that becomes "". */
export function startValues(fields: Fields, saved: Values | null): Values {
  return Object.fromEntries(
    Object.entries(fields).map(([name, field]) => {
      const value = saved?.[name];
      if (value === undefined || value === null) return [name, blankValue(field)];
      if (field.kind === "group") return [name, startValues(field.fields, value as Values)];
      if (field.kind === "list") return [name, (value as Values[]).map((item) => startValues(field.fields, item))];
      return [name, value];
    }),
  );
}

/** Tidies values before they are sent: empty lines go, and empty texts become null where the field says so. */
export function finishValues(fields: Fields, values: Values): Values {
  return Object.fromEntries(
    Object.entries(fields).map(([name, field]) => {
      const value = values[name];
      if (field.kind === "lines") return [name, (value as string[]).map((line) => line.trim()).filter(Boolean)];
      if (field.kind === "group") return [name, finishValues(field.fields, value as Values)];
      if (field.kind === "list") return [name, (value as Values[]).map((item) => finishValues(field.fields, item))];
      if (field.nullable && typeof value === "string" && value.trim() === "") return [name, null];
      return [name, value];
    }),
  );
}
