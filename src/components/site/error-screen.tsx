"use client";

import { Bean } from "@/components/brand/bean";
import { Button } from "@/components/ui/button";

/** What Next.js hands to every error page. `retry` loads the failed part of the page again. */
export type ErrorPageProps = { error: unknown; retry: () => void };

/** Shown to visitors when a page fails. The cause is in the server's log, never on the page. */
export function ErrorScreen({ retry }: Pick<ErrorPageProps, "retry">) {
  return (
    <section className="gutter relative isolate flex min-h-svh items-end overflow-clip bg-espresso pt-40 pb-20 text-white">
      <Bean className="absolute top-[8%] -right-[14%] -z-10 h-[110%] rotate-[9deg] max-sm:-right-[45%]" bodyClassName="fill-espresso-800" />
      <div>
        <h1 className="text-display">Something went wrong</h1>
        <p className="mt-6 max-w-[42ch] text-lead text-caramel-100">This page could not be shown. Please try again in a moment.</p>
        <Button tone="light" onClick={retry} className="mt-9">
          Try again
        </Button>
      </div>
    </section>
  );
}
