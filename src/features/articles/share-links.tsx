"use client";

import { useState } from "react";

const link = "inline-flex min-h-11 cursor-pointer items-center font-medium underline underline-offset-4 hover:decoration-2";

/** Plain links: no social network's code runs on the page. */
export function ShareLinks({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  };
  return (
    <div className="mt-10 flex flex-wrap items-center gap-x-7 border-t border-espresso-300 pt-5">
      <h2 className="text-base">Share</h2>
      <a className={link} target="_blank" rel="noopener noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}>
        Facebook
      </a>
      <a className={link} target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`}>
        WhatsApp
      </a>
      <button type="button" onClick={copy} className={link}>
        Copy link
      </button>
      <span role="status">{copied === "yes" ? "Copied" : copied === "failed" ? "Copy the address from your browser instead." : ""}</span>
    </div>
  );
}
