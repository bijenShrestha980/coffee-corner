"use client";

import { ArrowDown, ArrowUp, ChevronsUp, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import Image from "next/image";
import { type ReactNode, useState } from "react";

import { AdminButton } from "@/components/ui/admin-button";
import { Dialog } from "@/components/ui/dialog";
import { destroyRecordAction, moveRecordAction, removeRecordAction, restoreRecordAction, saveRecordAction } from "@/features/admin/actions/records";
import { capital } from "@/features/admin/form/field-input";
import type { Fields, Photos, Values } from "@/features/admin/form/fields";
import { RecordForm } from "@/features/admin/form/record-form";
import { type RecordKind, recordKinds } from "@/features/admin/kinds";
import type { Photo } from "@/features/home/types";
import { ActionButton } from "./action-button";

export type ManagedRow = { id: string; title: string; detail?: string; photo?: Photo | null; /** Shown after the title, such as "Hidden". */ note?: string; values: Values; /** Said in the delete question. */ deleteNote?: string };

type RecordManagerProps = {
  kind: RecordKind;
  fields: Fields;
  rows: ManagedRow[];
  photos?: Photos;
  /** Starting values for a new one. */
  defaults?: Values;
  /** Lets staff change the order visitors see. */
  ordered?: boolean;
  /** Deleting moves to the trash instead of removing for good. */
  trash?: boolean;
  /** The rows are what is in the trash. */
  inTrash?: boolean;
  empty: string;
  /** Large pictures in a grid instead of a list. */
  grid?: boolean;
  /** Replaces the usual "Add" button. Null leaves it out. */
  add?: ReactNode;
};

/** A list whose entries are small enough to edit in a dialog: categories, instructors, testimonials and so on. */
export function RecordManager({ kind, fields, rows, photos, defaults = {}, ordered, trash, inTrash, empty, grid, add }: RecordManagerProps) {
  const [editing, setEditing] = useState<ManagedRow | "new" | null>(null);
  const noun = recordKinds[kind].one;

  const tools = (row: ManagedRow, i: number) => (
    <div className="flex flex-wrap items-center">
      {inTrash ? (
        <>
          <ActionButton look="quiet" action={() => restoreRecordAction(kind, row.id)}>
            <RotateCcw aria-hidden="true" />
            Restore<span className="sr-only"> {row.title}</span>
          </ActionButton>
          <ActionButton look="quiet" action={() => destroyRecordAction(kind, row.id)} confirm={{ title: `Delete “${row.title}” for good?`, body: "This cannot be undone.", label: "Delete for good" }}>
            <Trash2 aria-hidden="true" />
            Delete for good<span className="sr-only">: {row.title}</span>
          </ActionButton>
        </>
      ) : (
        <>
          {ordered && rows.length > 1 && (
            <>
              {grid && (
                <Move kind={kind} row={row} direction="first" disabled={i === 0}>
                  <ChevronsUp aria-hidden="true" />
                </Move>
              )}
              <Move kind={kind} row={row} direction="up" disabled={i === 0}>
                <ArrowUp aria-hidden="true" />
              </Move>
              <Move kind={kind} row={row} direction="down" disabled={i === rows.length - 1}>
                <ArrowDown aria-hidden="true" />
              </Move>
            </>
          )}
          <AdminButton look="quiet" title="Edit" onClick={() => setEditing(row)}>
            <Pencil aria-hidden="true" />
            <span className="sr-only">Edit {row.title}</span>
          </AdminButton>
          <ActionButton
            look="quiet"
            title="Delete"
            action={() => removeRecordAction(kind, row.id)}
            confirm={{ title: `Delete “${row.title}”?`, body: [row.deleteNote, trash ? "It moves to the trash, where you can restore it." : "This cannot be undone."].filter(Boolean).join(" "), label: "Delete" }}
          >
            <Trash2 aria-hidden="true" />
            <span className="sr-only">Delete {row.title}</span>
          </ActionButton>
        </>
      )}
    </div>
  );

  return (
    <>
      {!inTrash && add !== null && (
        <div className="mb-6">
          {add ?? (
            <AdminButton look="primary" onClick={() => setEditing("new")}>
              <Plus aria-hidden="true" />
              Add {noun}
            </AdminButton>
          )}
        </div>
      )}
      {rows.length === 0 && <p className="border-y border-espresso-200 py-10 text-espresso-700">{inTrash ? "The trash is empty." : empty}</p>}
      {grid ? (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 xl:grid-cols-4">
          {rows.map((row, i) => (
            <li key={row.id} className="min-w-0">
              <div className="relative aspect-[4/3] bg-caramel-100">{row.photo && <Image src={row.photo.src} alt={row.photo.alt} fill sizes="18rem" className="object-contain" />}</div>
              <p className="mt-2 truncate font-medium">{row.title}</p>
              <p className="truncate text-[0.9375rem] text-espresso-700">{[row.detail, row.note].filter(Boolean).join(", ") || "\u00a0"}</p>
              <div className="max-sm:[&_button]:w-1/5 max-sm:[&_button]:px-0! sm:-ml-2.5">{tools(row, i)}</div>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="border-t border-espresso-200 empty:hidden">
          {rows.map((row, i) => (
            <li key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-espresso-200 py-2.5">
              {row.photo !== undefined && <div className="relative size-14 shrink-0 bg-caramel-100">{row.photo && <Image src={row.photo.src} alt="" fill sizes="4rem" className="object-cover" />}</div>}
              <div className="min-w-0 grow basis-52">
                <p className="font-medium break-words">
                  {row.title}
                  {row.note && <span className="font-normal text-espresso-700"> ({row.note})</span>}
                </p>
                {row.detail && <p className="line-clamp-2 text-[0.9375rem] text-espresso-700">{row.detail}</p>}
              </div>
              {tools(row, i)}
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <Dialog title={editing === "new" ? `New ${noun}` : `Edit ${noun}`} onClose={() => setEditing(null)}>
          <RecordForm fields={fields} photos={photos} values={editing === "new" ? defaults : editing.values} save={(values) => saveRecordAction(kind, editing === "new" ? null : editing.id, values)} onSaved={() => setEditing(null)} submitLabel={editing === "new" ? `Add ${noun}` : "Save"} />
        </Dialog>
      )}
    </>
  );
}

const moves = { first: "Move to the front", up: "Move earlier", down: "Move later" } as const;

export function Move({ kind, row, direction, disabled, children }: { kind: RecordKind; row: { id: string; title: string }; direction: keyof typeof moves; disabled: boolean; children: ReactNode }) {
  return (
    <ActionButton look="quiet" title={moves[direction]} disabled={disabled} action={() => moveRecordAction(kind, row.id, direction)}>
      {children}
      <span className="sr-only">
        {moves[direction]}: {capital(row.title)}
      </span>
    </ActionButton>
  );
}
