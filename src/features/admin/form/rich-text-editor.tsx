"use client";

import Image from "@tiptap/extension-image";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, type LucideIcon, Minus, Quote, Redo2, Strikethrough, Undo2, Unlink } from "lucide-react";
import { useState } from "react";

import { AdminButton } from "@/components/ui/admin-button";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/cn";
import { MediaPicker } from "./media-picker";

const allowedLink = /^(https:\/\/|mailto:|tel:|\/(?!\/))/i;

/* Offers exactly what cleanRichText() in src/server/rich-text.ts keeps. Change both together. */
const extensions = [
  StarterKit.configure({ heading: { levels: [2, 3] }, code: false, codeBlock: false, underline: false, link: { openOnClick: false, autolink: false, protocols: ["mailto", "tel"], isAllowedUri: (url) => allowedLink.test(url) } }),
  Image,
];
type EditorProps = { value: string; onChange: (html: string) => void; label: string; describedBy?: string; invalid?: boolean };

export function RichTextEditor({ value, onChange, label, describedBy, invalid }: EditorProps) {
  const [open, setOpen] = useState<"link" | "image" | null>(null);
  const editor = useEditor({
    extensions,
    content: value,
    // Safe because this file is only loaded in the browser. Starting later would leave the toolbar state empty.
    immediatelyRender: true,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
        ...(describedBy && { "aria-describedby": describedBy }),
        ...(invalid && { "aria-invalid": "true" }),
        class: "rich-text min-h-64 px-4 py-4 outline-none",
      },
    },
  });
  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      strike: editor.isActive("strike"),
      h2: editor.isActive("heading", { level: 2 }),
      h3: editor.isActive("heading", { level: 3 }),
      bullets: editor.isActive("bulletList"),
      numbers: editor.isActive("orderedList"),
      quote: editor.isActive("blockquote"),
      link: editor.isActive("link"),
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    }),
  });

  const run = () => editor.chain().focus();
  return (
    <div className={cn("border border-espresso-500 bg-white focus-within:border-espresso focus-within:outline-2 focus-within:-outline-offset-1 focus-within:outline-espresso", invalid && "border-danger")}>
      <div role="group" aria-label={`Formatting for ${label.toLowerCase()}`} className="sticky top-0 z-10 flex flex-wrap gap-0.5 border-b border-espresso-200 bg-white p-1">
        <Tool icon={Heading2} label="Heading" on={active.h2} act={() => run().toggleHeading({ level: 2 }).run()} />
        <Tool icon={Heading3} label="Small heading" on={active.h3} act={() => run().toggleHeading({ level: 3 }).run()} />
        <Tool icon={Bold} label="Bold" on={active.bold} act={() => run().toggleBold().run()} />
        <Tool icon={Italic} label="Italic" on={active.italic} act={() => run().toggleItalic().run()} />
        <Tool icon={Strikethrough} label="Strikethrough" on={active.strike} act={() => run().toggleStrike().run()} />
        <Tool icon={List} label="List" on={active.bullets} act={() => run().toggleBulletList().run()} />
        <Tool icon={ListOrdered} label="Numbered list" on={active.numbers} act={() => run().toggleOrderedList().run()} />
        <Tool icon={Quote} label="Quotation" on={active.quote} act={() => run().toggleBlockquote().run()} />
        <Tool icon={Minus} label="Dividing line" act={() => run().setHorizontalRule().run()} />
        <Tool icon={Link2} label="Link" on={active.link} act={() => setOpen("link")} />
        {active.link && <Tool icon={Unlink} label="Remove link" act={() => run().extendMarkRange("link").unsetLink().run()} />}
        <Tool icon={ImagePlus} label="Image" act={() => setOpen("image")} />
        <Tool icon={Undo2} label="Undo" disabled={!active.canUndo} act={() => run().undo().run()} />
        <Tool icon={Redo2} label="Redo" disabled={!active.canRedo} act={() => run().redo().run()} />
      </div>
      <EditorContent editor={editor} />
      {open === "link" && (
        <LinkDialog
          current={(editor.getAttributes("link").href as string | undefined) ?? ""}
          needsText={editor.state.selection.empty && !active.link}
          onClose={() => setOpen(null)}
          onSave={(href, text) => {
            setOpen(null);
            if (text) run().insertContent({ type: "text", text, marks: [{ type: "link", attrs: { href } }] }).run();
            else run().extendMarkRange("link").setLink({ href }).run();
          }}
        />
      )}
      {open === "image" && (
        <MediaPicker
          onClose={() => setOpen(null)}
          onPick={([image]) => {
            setOpen(null);
            if (image) run().setImage({ src: image.src, alt: image.alt, width: image.width, height: image.height }).run();
          }}
        />
      )}
    </div>
  );
}

function Tool({ icon: Icon, label, on, act, disabled }: { icon: LucideIcon; label: string; on?: boolean; act: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={act} disabled={disabled} aria-pressed={on} title={label} className={cn("grid size-10 cursor-pointer place-items-center hover:bg-caramel-100 disabled:cursor-default disabled:opacity-40", on && "bg-espresso text-white hover:bg-espresso-800")}>
      <Icon aria-hidden="true" className="size-4.5" />
      <span className="sr-only">{label}</span>
    </button>
  );
}

function LinkDialog({ current, needsText, onSave, onClose }: { current: string; needsText: boolean; onSave: (href: string, text: string) => void; onClose: () => void }) {
  const [address, setAddress] = useState(current);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const save = () => {
    const href = readAddress(address);
    if (!href) setError("Use an address that starts with https://, a page of this site such as /courses, or an email address.");
    else onSave(href, needsText ? text.trim() || href : "");
  };
  // Not a form: this dialog sits inside the form being edited.
  const onEnter = (event: React.KeyboardEvent) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    save();
  };
  const box = "mt-1 block min-h-11 w-full border border-espresso-500 px-3";
  return (
    <Dialog title="Link" onClose={onClose}>
      <div className="grid gap-5">
        {needsText && (
          <label className="font-medium">
            Text to show
            <input value={text} onChange={(event) => setText(event.target.value)} onKeyDown={onEnter} className={box} />
          </label>
        )}
        <label className="font-medium">
          Address
          <input value={address} onChange={(event) => setAddress(event.target.value)} onKeyDown={onEnter} placeholder="https:// or /courses" aria-invalid={error ? true : undefined} className={cn(box, "placeholder:text-espresso-600")} />
        </label>
        {error && (
          <p role="alert" className="font-medium text-danger">
            {error}
          </p>
        )}
        <div>
          <AdminButton look="primary" onClick={save}>
            Save link
          </AdminButton>
        </div>
      </div>
    </Dialog>
  );
}

/** Accepts "example.com" and "name@example.com" as people type them. Null when it cannot be a safe link. */
function readAddress(typed: string) {
  const value = typed.trim();
  if (allowedLink.test(value)) return value;
  if (/^[^\s@/:]+@[^\s@/:]+\.[a-z]{2,}$/i.test(value)) return `mailto:${value}`;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/\S*)?$/i.test(value)) return `https://${value}`;
  return null;
}
