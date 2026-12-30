"use client";

import { Check, Upload } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { AdminButton } from "@/components/ui/admin-button";
import { Dialog } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import type { LibraryImage } from "@/server/admin/media";
import { acceptedImages, searchLibrary, uploadImage } from "./upload";

const pageSize = 30;

/** Choose from the library, or upload something new. `onPick` receives one image, or several with `many`. */
export function MediaPicker({ many = false, onPick, onClose }: { many?: boolean; onPick: (images: LibraryImage[]) => void; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [library, setLibrary] = useState<{ images: LibraryImage[]; total: number } | null>(null);
  const [chosen, setChosen] = useState<LibraryImage[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      searchLibrary(query, page).then(
        (result) => {
          if (!current) return;
          setLibrary((before) => (page > 1 && before ? { ...result, images: [...before.images, ...result.images.filter(({ id }) => !before.images.some((image) => image.id === id))] } : result));
          setError(null);
        },
        (reason: Error) => current && setError(reason.message),
      );
    }, 200);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [query, page]);

  const isChosen = (image: LibraryImage) => chosen.some(({ id }) => id === image.id);
  const choose = (image: LibraryImage) => {
    if (!many) onPick([image]);
    else setChosen(isChosen(image) ? chosen.filter(({ id }) => id !== image.id) : [...chosen, image]);
  };

  return (
    <Dialog title={many ? "Choose images" : "Choose an image"} onClose={onClose} wide>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <label className="block grow sm:max-w-sm">
          <span className="font-medium">Search</span>
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="File name or description"
            className="mt-1 block min-h-11 w-full border border-espresso-500 px-3 placeholder:text-espresso-600"
          />
        </label>
        <UploadButton
          onUploaded={(images) => {
            setLibrary((before) => ({ images: [...images, ...(before?.images ?? [])], total: (before?.total ?? 0) + images.length }));
            if (many) setChosen([...chosen, ...images]);
            else if (images.length === 1) onPick(images);
          }}
        />
      </div>
      {error && (
        <div className="mt-5">
          <Notice tone="danger">{error}</Notice>
        </div>
      )}
      {library?.images.length === 0 && <p className="mt-8">{query ? "No image matches that search." : "The library is empty. Upload the first image."}</p>}
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
        {library?.images.map((image) => (
          <li key={image.id}>
            <button type="button" onClick={() => choose(image)} aria-pressed={many ? isChosen(image) : undefined} className={cn("relative block w-full cursor-pointer text-left outline-offset-2 hover:opacity-85", isChosen(image) && "ring-3 ring-espresso ring-offset-2")}>
              <span className="relative block aspect-square overflow-hidden bg-caramel-100">
                <Image src={image.src} alt="" fill sizes="12rem" className="object-contain" />
              </span>
              <span className="mt-1.5 block truncate text-sm">{image.alt || image.name}</span>
              {isChosen(image) && <Check aria-hidden="true" className="absolute top-2 right-2 size-6 bg-espresso p-1 text-white" />}
            </button>
          </li>
        ))}
      </ul>
      {library && library.images.length < library.total && (
        <AdminButton onClick={() => setPage(Math.ceil(library.images.length / pageSize) + 1)} className="mt-6">
          Show more
        </AdminButton>
      )}
      {many && (
        <div className="sticky -bottom-7 -mx-7 mt-7 -mb-7 border-t border-espresso-200 bg-white px-7 py-4">
          <AdminButton look="primary" disabled={chosen.length === 0} onClick={() => onPick(chosen)}>
            {chosen.length === 0 ? "Choose images above" : `Add ${chosen.length} ${chosen.length === 1 ? "image" : "images"}`}
          </AdminButton>
        </div>
      )}
    </Dialog>
  );
}

export function UploadButton({ onUploaded, look = "primary" }: { onUploaded: (images: LibraryImage[]) => void; look?: "primary" | "plain" }) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);

  async function upload(files: File[]) {
    const done: LibraryImage[] = [];
    const failed: string[] = [];
    // One at a time, which keeps slow connections usable.
    for (const [i, file] of files.entries()) {
      setProgress(files.length > 1 ? `Uploading ${i + 1} of ${files.length}…` : "Uploading…");
      try {
        done.push(await uploadImage(file));
      } catch (error) {
        failed.push(error instanceof Error ? error.message : "The upload failed.");
      }
    }
    setProgress(null);
    setProblems(failed);
    if (input.current) input.current.value = "";
    if (done.length > 0) onUploaded(done);
  }

  return (
    <div>
      <input ref={input} type="file" accept={acceptedImages} multiple tabIndex={-1} aria-label="Image files" className="sr-only" onChange={(event) => void upload([...(event.target.files ?? [])])} />
      <AdminButton look={look} disabled={progress !== null} onClick={() => input.current?.click()}>
        <Upload aria-hidden="true" />
        {progress ?? "Upload images"}
      </AdminButton>
      <div role="alert">
        {problems.map((problem) => (
          <p key={problem} className="mt-2 text-[0.9375rem] font-medium text-danger">
            {problem}
          </p>
        ))}
      </div>
    </div>
  );
}
