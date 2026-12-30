"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState, useTransition } from "react";

import { AdminButton } from "@/components/ui/admin-button";
import { Dialog } from "@/components/ui/dialog";
import { Notice, TextField } from "@/components/ui/field";
import { deleteMediaAction, describeMediaAction } from "@/features/admin/actions/site";
import { UploadButton } from "@/features/admin/form/media-picker";
import { formatDateTime } from "@/lib/dates";
import type { LibraryImage } from "@/server/admin/media";
import { ActionButton } from "./action-button";

export function MediaLibrary({ images }: { images: LibraryImage[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<LibraryImage | null>(null);
  return (
    <>
      <div className="mb-6">
        <UploadButton onUploaded={() => router.refresh()} />
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 xl:grid-cols-5">
        {images.map((image) => (
          <li key={image.id} className="min-w-0">
            <button type="button" onClick={() => setOpen(image)} className="block w-full cursor-pointer text-left hover:opacity-85">
              <span className="relative block aspect-square bg-caramel-100">
                <Image src={image.src} alt="" fill sizes="14rem" className="object-contain" />
              </span>
              <span className="mt-2 block truncate text-[0.9375rem]">{image.name}</span>
            </button>
            {!image.alt && <p className="text-sm text-danger">No description</p>}
          </li>
        ))}
      </ul>
      {open && <ImageDialog image={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function ImageDialog({ image, onClose }: { image: LibraryImage; onClose: () => void }) {
  const [alt, setAlt] = useState(image.alt);
  const [uses, setUses] = useState<{ where: string; title: string }[] | "failed" | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();

  useEffect(() => {
    let current = true;
    fetch(`/api/admin/media/${image.id}`)
      .then((response) => (response.ok ? (response.json() as Promise<{ uses: { where: string; title: string }[] }>) : null))
      .then((reply) => current && setUses(reply?.uses ?? "failed"))
      .catch(() => current && setUses("failed"));
    return () => {
      current = false;
    };
  }, [image.id]);

  const save = (event: FormEvent) => {
    event.preventDefault();
    start(async () => {
      const result = await describeMediaAction(image.id, { alt }).catch(() => null);
      setMessage(result?.ok ? { ok: true, text: "Saved." } : { ok: false, text: result?.message ?? "The site could not be reached. Nothing was saved." });
    });
  };

  return (
    <Dialog title={image.name} onClose={onClose}>
      <div className="relative h-[45dvh] bg-caramel-100">
        <Image src={image.src} alt={image.alt} fill sizes="42rem" className="object-contain" />
      </div>
      <p className="mt-3 text-[0.9375rem] text-espresso-700">
        {image.width} by {image.height} pixels, {Math.max(1, Math.round(image.sizeBytes / 1024))} KB, added {formatDateTime(image.createdAt)}
      </p>
      <form onSubmit={save} className="mt-6 grid gap-4">
        <TextField label="What the image shows" hint="Read aloud to people who cannot see it. One short sentence." name="alt" maxLength={300} value={alt} onChange={(event) => setAlt(event.target.value)} />
        {message && <Notice tone={message.ok ? "success" : "danger"}>{message.text}</Notice>}
        <div>
          <AdminButton type="submit" look="primary" disabled={busy}>
            {busy ? "Saving…" : "Save description"}
          </AdminButton>
        </div>
      </form>
      <div className="mt-8 border-t border-espresso-200 pt-5">
        {uses === null && <p>Checking where this image is used…</p>}
        {uses === "failed" && <p>It could not be checked where this image is used. Close this and try again.</p>}
        {Array.isArray(uses) && uses.length > 0 && (
          <>
            <p className="font-medium">Used in</p>
            <ul className="mt-1">
              {uses.map((use) => (
                <li key={`${use.where}-${use.title}`}>
                  {use.where}: {use.title}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[0.9375rem] text-espresso-700">To delete it, replace it in these places first.</p>
          </>
        )}
        {uses?.length === 0 && (
          <div className="flex flex-wrap items-center gap-4">
            <p>This image is not used anywhere.</p>
            <DeleteImage id={image.id} name={image.name} onDeleted={onClose} />
          </div>
        )}
      </div>
    </Dialog>
  );
}

function DeleteImage({ id, name, onDeleted }: { id: string; name: string; onDeleted: () => void }) {
  return (
    <ActionButton
      look="danger"
      confirm={{ title: `Delete “${name}”?`, body: "The file is removed for good.", label: "Delete" }}
      action={async () => {
        const result = await deleteMediaAction(id);
        if (result.ok) onDeleted();
        return result;
      }}
    >
      Delete
    </ActionButton>
  );
}
