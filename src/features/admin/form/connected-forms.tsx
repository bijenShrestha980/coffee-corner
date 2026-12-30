"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { saveRecordAction } from "@/features/admin/actions/records";
import { savePageSectionAction, saveSettingsAction } from "@/features/admin/actions/site";
import type { RecordKind } from "@/features/admin/kinds";
import type { Fields, Photos, Values } from "./fields";
import { type FormSection, RecordForm } from "./record-form";

/* Server components cannot pass functions to RecordForm, so these connect it to the right action. */

/** A course or article on its own page. A new one moves to its edit page after the first save. */
export function ContentForm({ kind, id, path, children, ...form }: { kind: RecordKind; id: string | null; path: string; fields: Fields; sections: FormSection[]; values: Values; photos: Photos; children?: ReactNode }) {
  const router = useRouter();
  return (
    <RecordForm {...form} save={(values) => saveRecordAction(kind, id, values)} onSaved={(saved) => !id && router.replace(`${path}/${saved.id}?created=1`)}>
      {children}
    </RecordForm>
  );
}

export function SectionForm({ page, section, ...form }: { page: string; section: string; fields: Fields; values: Values }) {
  return <RecordForm {...form} save={(values) => savePageSectionAction(page, section, values)} savedMessage="Saved. The website is up to date." />;
}

export function SettingsForm({ group, ...form }: { group: string; fields: Fields; values: Values }) {
  return <RecordForm {...form} save={(values) => saveSettingsAction(group, values)} savedMessage="Saved. The website uses it now." />;
}
