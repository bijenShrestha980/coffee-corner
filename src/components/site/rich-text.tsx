import { cn } from "@/lib/cn";

/** Takes HTML that has already been through cleanRichText() in src/server/rich-text.ts, and nothing else. */
export function RichText({ cleanHtml, className }: { cleanHtml: string; className?: string }) {
  return <div className={cn("rich-text", className)} dangerouslySetInnerHTML={{ __html: cleanHtml }} />;
}

/** Plain text where empty lines separate paragraphs. */
export function Paragraphs({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("space-y-5", className)}>
      {text.split(/\n\s*\n/).map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </div>
  );
}
