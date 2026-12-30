"use client";

import type { ErrorPageProps } from "@/components/site/error-screen";
import { AdminButton } from "@/components/ui/admin-button";

export default function AdminError({ retry }: ErrorPageProps) {
  return (
    <>
      <h1 className="text-[2.25rem] leading-tight tracking-[-0.03em]">Something went wrong</h1>
      <p className="mt-3 mb-8">This page could not be shown. Your saved work is safe. Please try again in a moment.</p>
      <AdminButton look="primary" onClick={retry}>
        Try again
      </AdminButton>
    </>
  );
}
