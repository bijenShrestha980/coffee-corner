import type { Metadata } from "next";

import { Bean } from "@/components/brand/bean";
import { ButtonLink } from "@/components/ui/button-link";
import SiteLayout from "./(site)/layout";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <SiteLayout>
      <section className="gutter relative isolate flex min-h-svh items-end overflow-clip bg-espresso pt-40 pb-20 text-white">
        <Bean className="absolute top-[8%] -right-[14%] -z-10 h-[110%] rotate-[9deg] max-sm:-right-[45%]" bodyClassName="fill-espresso-800" />
        <div>
          <h1 className="text-display">This page isn’t here</h1>
          <p className="mt-6 max-w-[42ch] text-lead text-caramel-100">
            It may have moved, or the address may have a typing mistake.
          </p>
          <ButtonLink href="/" className="mt-9">
            Go to the homepage
          </ButtonLink>
        </div>
      </section>
    </SiteLayout>
  );
}
