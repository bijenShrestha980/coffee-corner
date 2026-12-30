"use client";

import { useEffect } from "react";

import { markReadAction } from "@/features/admin/actions/staff";

/** Opening a page clears the notices about it. */
export function MarkRead({ href }: { href: string }) {
  useEffect(() => {
    void markReadAction(href).catch(() => {});
  }, [href]);
  return null;
}
