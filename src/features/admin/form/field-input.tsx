"use client";

import { ArrowDown, ArrowUp, ImagePlus, Plus, X } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { type ReactNode, useId, useState } from "react";

import { AdminButton } from "@/components/ui/admin-button";
import { Checkbox, FieldError, SelectField, TextArea, TextField } from "@/components/ui/field";
import type { Photo } from "@/features/home/types";
import { cn } from "@/lib/cn";
import type { LibraryImage } from "@/server/admin/media";
import { blankValues, type Field, type Fields, type Photos, type Values } from "./fields";
import { MediaPicker } from "./media-picker";

/** The editor is large, so only forms that need it load it. */
const RichTextEditor = dynamic(() => import("./rich-text-editor").then((module) => module.RichTextEditor), { ssr: false, loading: () => <div className="min-h-80 border border-espresso-500" /> });

type InputProps<F extends Field = Field> = {
  field: F;
  value: unknown;
  onChange: (value: unknown) => void;
  /** Where this control is in the form, such as "curriculum.0.title". */
  path: string;
  errors: Record<string, string>;
  photos: Photos;
};
type Of<K extends Field["kind"]> = InputProps<Extract<Field, { kind: K }>>;

export function FieldInput(props: InputProps) {
  const { field, value, onChange, path, errors } = props;
  const common = { label: field.label, hint: field.hint, error: errors[path], required: !field.optional, name: path };
  switch (field.kind) {
    case "text":
      return <TextField {...common} type={field.type ?? "text"} maxLength={field.max} value={value as string} onChange={(event) => onChange(event.target.value)} autoComplete="off" className={cn(field.width === "short" && "max-w-xs")} />;
    case "area":
      return <TextArea {...common} rows={field.rows ?? 4} maxLength={field.max} value={value as string} onChange={(event) => onChange(event.target.value)} />;
    case "number":
      return <TextField {...common} type="number" inputMode="numeric" min={field.min} max={field.max} step={1} value={(value as number | null) ?? ""} onChange={(event) => onChange(event.target.value === "" ? null : Number(event.target.value))} className="max-w-xs" />;
    case "lines":
      return <TextArea {...common} rows={field.rows ?? 4} value={(value as string[]).join("\n")} onChange={(event) => onChange(event.target.value === "" ? [] : event.target.value.split("\n"))} error={errors[path] ?? firstBelow(errors, path)} />;
    case "switch":
      return (
        <Checkbox name={path} hint={field.hint} error={errors[path]} checked={Boolean(value)} onChange={(event) => onChange(event.target.checked)}>
          {field.label}
        </Checkbox>
      );
    case "select":
      return (
        <SelectField {...common} value={(value as string | null) ?? ""} onChange={(event) => onChange(event.target.value || null)} className="max-w-md">
          {field.empty !== undefined && <option value="">{field.empty}</option>}
          {field.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </SelectField>
      );
    case "choices":
      return <Choices {...props} field={field} />;
    case "rich":
      return <RichInput {...props} field={field} />;
    case "image":
      return <ImageInput {...props} field={field} />;
    case "images":
      return <ImagesInput {...props} field={field} />;
    case "photo":
      return <PhotoInput {...props} field={field} />;
    case "photos":
      return <PhotosInput {...props} field={field} />;
    case "group":
      return (
        <Frame {...props}>
          <FieldGrid {...props} fields={field.fields} values={value as Values} onChange={onChange} />
        </Frame>
      );
    case "list":
      return <ListInput {...props} field={field} />;
  }
}

/** Draws a set of fields under each other. */
export function FieldGrid({ fields, names = Object.keys(fields), values, onChange, path, errors, photos }: Omit<InputProps, "field" | "value" | "onChange"> & { fields: Fields; names?: string[]; values: Values; onChange: (values: Values) => void }) {
  return (
    <div className="grid gap-6">
      {names.map((name) => (
        <FieldInput key={name} field={fields[name]!} value={values[name]} onChange={(value) => onChange({ ...values, [name]: value })} path={path ? `${path}.${name}` : name} errors={errors} photos={photos} />
      ))}
    </div>
  );
}

const firstBelow = (errors: Record<string, string>, path: string) => Object.entries(errors).find(([key]) => key.startsWith(`${path}.`))?.[1];

/** For controls made of several parts. The legend names them all for screen readers. */
function Frame({ field, path, errors, children }: Pick<InputProps, "field" | "path" | "errors"> & { children: ReactNode }) {
  const id = useId();
  return (
    <fieldset aria-describedby={[field.hint && `${id}-hint`, errors[path] && `${id}-error`].filter(Boolean).join(" ") || undefined} className="min-w-0">
      <legend className="font-medium">
        {field.label}
        {field.optional && <span className="font-normal text-espresso-600"> (optional)</span>}
      </legend>
      {field.hint && (
        <p id={`${id}-hint`} className="mt-0.5 text-[0.9375rem] text-espresso-700">
          {field.hint}
        </p>
      )}
      <div className="mt-2">{children}</div>
      <FieldError id={`${id}-error`}>{errors[path]}</FieldError>
    </fieldset>
  );
}

function Choices(props: Of<"choices">) {
  const { field, value, onChange } = props;
  const chosen = value as string[];
  return (
    <Frame {...props}>
      {field.options.length === 0 && <p className="text-espresso-700">{field.none ?? "There is nothing to choose yet."}</p>}
      <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
        {field.options.map((option) => (
          <Checkbox key={option.value} checked={chosen.includes(option.value)} onChange={(event) => onChange(event.target.checked ? [...chosen, option.value] : chosen.filter((id) => id !== option.value))}>
            {option.label}
          </Checkbox>
        ))}
      </div>
    </Frame>
  );
}

function RichInput({ field, value, onChange, path, errors }: Of<"rich">) {
  const id = useId();
  return (
    <div>
      <p className="font-medium">
        {field.label}
        {field.optional && <span className="font-normal text-espresso-600"> (optional)</span>}
      </p>
      {field.hint && (
        <p id={`${id}-hint`} className="mt-0.5 text-[0.9375rem] text-espresso-700">
          {field.hint}
        </p>
      )}
      <div className="mt-2">
        <RichTextEditor label={field.label} value={value as string} onChange={onChange} describedBy={field.hint && `${id}-hint`} invalid={Boolean(errors[path])} />
      </div>
      <FieldError id={`${id}-error`}>{errors[path]}</FieldError>
    </div>
  );
}

function Thumbnail({ photo, className }: { photo: Photo | undefined; className?: string }) {
  return <div className={cn("relative overflow-hidden bg-caramel-100", className)}>{photo && <Image src={photo.src} alt={photo.alt} fill sizes="16rem" className="object-contain" />}</div>;
}

/** Choose, replace and remove buttons next to a picture. */
function OneImage({ photo, label, invalid, onPick, onRemove }: { photo: Photo | undefined; label: string; invalid: boolean; onPick: (image: LibraryImage) => void; onRemove: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-4">
      {photo && <Thumbnail photo={photo} className="aspect-[4/3] w-48" />}
      <div className="flex flex-wrap gap-2">
        <AdminButton onClick={() => setOpen(true)} aria-invalid={invalid ? true : undefined}>
          <ImagePlus aria-hidden="true" />
          {photo ? "Replace" : "Choose an image"}
          <span className="sr-only"> for {label}</span>
        </AdminButton>
        {photo && (
          <AdminButton onClick={onRemove}>
            Remove<span className="sr-only"> {label}</span>
          </AdminButton>
        )}
      </div>
      {open && (
        <MediaPicker
          onClose={() => setOpen(false)}
          onPick={([image]) => {
            setOpen(false);
            if (image) onPick(image);
          }}
        />
      )}
    </div>
  );
}

function ImageInput(props: Of<"image">) {
  const { field, value, onChange, path, errors, photos } = props;
  // Images picked since the page loaded are not among `photos`.
  const [picked, setPicked] = useState<LibraryImage | null>(null);
  const photo: Photo | undefined = value === null ? undefined : picked && picked.id === value ? picked : photos[value as string];
  return (
    <Frame {...props}>
      <OneImage
        photo={photo}
        label={field.label}
        invalid={Boolean(errors[path])}
        onPick={(image) => {
          setPicked(image);
          onChange(image.id);
        }}
        onRemove={() => onChange(null)}
      />
    </Frame>
  );
}

function PhotoInput(props: Of<"photo">) {
  const { field, value, onChange, path, errors } = props;
  const photo = value as Photo | null;
  return (
    <Frame {...props}>
      <OneImage photo={photo ?? undefined} label={field.label} invalid={Boolean(errors[path])} onPick={({ src, alt, width, height }) => onChange(field.sized ? { src, alt, width, height } : { src, alt })} onRemove={() => onChange(null)} />
      {photo && <TextField label="What the image shows" hint="Read aloud to people who cannot see it." name={`${path}.alt`} value={photo.alt} maxLength={300} onChange={(event) => onChange({ ...photo, alt: event.target.value })} error={errors[`${path}.alt`]} className="mt-4" />}
    </Frame>
  );
}

function PhotosInput(props: Of<"photos">) {
  const { field, value, onChange, path, errors, photos } = props;
  const list = value as Photo[];
  // One empty place at the end, until the list is full.
  const places = list.length < field.count ? [...list, null] : list;
  return (
    <Frame {...props}>
      <div className="grid gap-6">
        {places.map((photo, i) => (
          <PhotoInput
            key={photo?.src ?? "empty"}
            field={{ kind: "photo", label: `Image ${i + 1}`, optional: true }}
            value={photo}
            onChange={(next) => onChange(next ? places.map((other, j) => (j === i ? next : other)).filter(Boolean) : list.filter((_, j) => j !== i))}
            path={`${path}.${i}`}
            errors={errors}
            photos={photos}
          />
        ))}
      </div>
    </Frame>
  );
}

function ImagesInput(props: Of<"images">) {
  const { value, onChange, photos } = props;
  const ids = value as string[];
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Photos>({});
  return (
    <Frame {...props}>
      {ids.length > 0 && (
        <ul className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {ids.map((id, i) => (
            <li key={id}>
              <Thumbnail photo={picked[id] ?? photos[id]} className="aspect-square" />
              <RowTools index={i} length={ids.length} noun={`image ${i + 1}`} onMove={(to) => onChange(moved(ids, i, to))} onRemove={() => onChange(ids.filter((other) => other !== id))} />
            </li>
          ))}
        </ul>
      )}
      <AdminButton onClick={() => setOpen(true)}>
        <ImagePlus aria-hidden="true" />
        Add images
      </AdminButton>
      {open && (
        <MediaPicker
          many
          onClose={() => setOpen(false)}
          onPick={(images) => {
            setOpen(false);
            setPicked({ ...picked, ...Object.fromEntries(images.map((image) => [image.id, image])) });
            onChange([...new Set([...ids, ...images.map(({ id }) => id)])]);
          }}
        />
      )}
    </Frame>
  );
}

function ListInput(props: Of<"list">) {
  const { field, value, onChange, path, errors, photos } = props;
  const items = value as Values[];
  // Keys that follow an item when it moves, so that focus and open editors move with it.
  const [keys, setKeys] = useState(() => items.map(() => crypto.randomUUID()));
  if (keys.length !== items.length) setKeys(items.map((_, i) => keys[i] ?? crypto.randomUUID()));
  const update = (nextItems: Values[], nextKeys: string[]) => {
    setKeys(nextKeys);
    onChange(nextItems);
  };
  const isFull = field.count !== undefined && items.length >= field.count;
  return (
    <Frame {...props}>
      {items.length > 0 && (
        <ol className="grid gap-4">
          {items.map((item, i) => (
            <li key={keys[i] ?? i} className="border border-espresso-200 p-4 sm:p-5">
              {!field.fixed && (
                <div className="-mt-2 -mr-2 mb-2 flex items-center justify-between gap-4">
                  <p className="text-[0.9375rem] font-medium text-caramel">
                    {capital(field.item)} {i + 1}
                  </p>
                  <RowTools index={i} length={items.length} noun={`${field.item} ${i + 1}`} onMove={(to) => update(moved(items, i, to), moved(keys, i, to))} onRemove={() => update(without(items, i), without(keys, i))} />
                </div>
              )}
              <FieldGrid fields={field.fields} values={item} onChange={(next) => onChange(items.map((other, j) => (j === i ? next : other)))} path={`${path}.${i}`} errors={errors} photos={photos} />
            </li>
          ))}
        </ol>
      )}
      {!field.fixed && !isFull && (
        <AdminButton onClick={() => update([...items, blankValues(field.fields)], [...keys, crypto.randomUUID()])} className={cn(items.length > 0 && "mt-4")}>
          <Plus aria-hidden="true" />
          Add {field.item}
        </AdminButton>
      )}
    </Frame>
  );
}

export function RowTools({ index, length, noun, onMove, onRemove }: { index: number; length: number; noun: string; onMove: (to: number) => void; onRemove: () => void }) {
  const tool = "grid size-10 cursor-pointer place-items-center hover:bg-caramel-100 disabled:cursor-default disabled:opacity-35 [&_svg]:size-4.5";
  return (
    <div className="flex">
      <button type="button" disabled={index === 0} onClick={() => onMove(index - 1)} title="Move earlier" className={tool}>
        <ArrowUp aria-hidden="true" />
        <span className="sr-only">Move {noun} earlier</span>
      </button>
      <button type="button" disabled={index === length - 1} onClick={() => onMove(index + 1)} title="Move later" className={tool}>
        <ArrowDown aria-hidden="true" />
        <span className="sr-only">Move {noun} later</span>
      </button>
      <button type="button" onClick={onRemove} title="Remove" className={tool}>
        <X aria-hidden="true" />
        <span className="sr-only">Remove {noun}</span>
      </button>
    </div>
  );
}

function moved<T>(list: T[], from: number, to: number) {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
const without = <T,>(list: T[], index: number) => list.filter((_, i) => i !== index);
export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
