"use client";

import { X } from "lucide-react";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/cn";
import { openDialog } from "@/lib/open-dialog";

/**
 * Built on the native dialog element, which keeps the keyboard inside, closes on Escape and returns focus to
 * the button that opened it. Render it only while it is open. It is placed at the end of the page, so pressing
 * Enter inside it cannot submit a form that surrounds it.
 */
export function Dialog({ title, onClose, wide, children }: { title: string; onClose: () => void; wide?: boolean; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  // A layout effect, because it is undone while the dialog is still on the page. Safari returns focus only then.
  useLayoutEffect(() => {
    const dialog = box.current;
    openDialog(dialog);
    return () => dialog?.close();
  }, []);
  return createPortal(
    <dialog
      ref={box}
      aria-label={title}
      // A dialog opened from this one sends the same event upwards. In development React also closes and reopens it once.
      onClose={(event) => event.target === event.currentTarget && !event.currentTarget.open && onClose()}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      className={cn("m-auto max-h-[92dvh] w-[calc(100vw-1.5rem)] overflow-y-auto overscroll-contain bg-white text-espresso backdrop:bg-espresso-950/60", wide ? "max-w-5xl" : "max-w-2xl")}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-6 border-b border-espresso-200 bg-white py-2 pr-2 pl-5 sm:pl-7">
        <h2 className="text-lg">{title}</h2>
        <button type="button" onClick={onClose} className="grid size-11 cursor-pointer place-items-center hover:bg-caramel-100">
          <X aria-hidden="true" className="size-5" />
          <span className="sr-only">Close</span>
        </button>
      </div>
      <div className="p-5 sm:p-7">{children}</div>
    </dialog>,
    document.body,
  );
}
