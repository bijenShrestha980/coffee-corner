"use client";

import { ImagePlus } from "lucide-react";
import { useState, useTransition } from "react";

import { AdminButton } from "@/components/ui/admin-button";
import { Notice } from "@/components/ui/field";
import { addGalleryImagesAction } from "@/features/admin/actions/records";
import type { Option } from "@/features/admin/form/fields";
import { MediaPicker } from "@/features/admin/form/media-picker";

/** Adds several images at once, all to one category. Captions come later, one by one. */
export function AddToGallery({ categories, current }: { categories: Option[]; current: string | null }) {
  const [open, setOpen] = useState(false);
  const [categoryId, setCategoryId] = useState(current ?? "");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();
  return (
    <div className="mb-8">
      <div className="flex flex-wrap items-end gap-3">
        <AdminButton look="primary" disabled={busy} onClick={() => setOpen(true)}>
          <ImagePlus aria-hidden="true" />
          {busy ? "Adding…" : "Add photos"}
        </AdminButton>
        {categories.length > 0 && (
          <label className="flex items-center gap-2 text-[0.9375rem]">
            to
            <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className="min-h-11 border border-espresso-500 bg-white px-3">
              <option value="">No category</option>
              {categories.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {message && (
        <div className="mt-4">
          <Notice tone={message.ok ? "success" : "danger"}>{message.text}</Notice>
        </div>
      )}
      {open && (
        <MediaPicker
          many
          onClose={() => setOpen(false)}
          onPick={(images) => {
            setOpen(false);
            start(async () => {
              const result = await addGalleryImagesAction({ mediaIds: images.map(({ id }) => id), categoryId: categoryId || null }).catch(() => null);
              setMessage(result?.ok ? { ok: true, text: result.data === 1 ? "1 photo added." : `${result.data} photos added.` } : { ok: false, text: result?.message ?? "The site could not be reached. Nothing was added." });
            });
          }}
        />
      )}
    </div>
  );
}
