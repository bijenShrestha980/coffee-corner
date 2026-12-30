import type { Metadata } from "next";
import Link from "next/link";

import { Bean } from "@/components/brand/bean";
import { Logo } from "@/components/brand/logo";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { manifest: "/staff.webmanifest" };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const { logo } = await getSettings("general");
  return (
    <div className="grid min-h-svh lg:grid-cols-[5fr_6fr]">
      <div className="relative isolate overflow-clip bg-espresso px-[max(5vw,1.25rem)] py-8 text-white max-lg:min-h-44">
        <div aria-hidden="true" className="contours absolute inset-0 -z-20 text-espresso-800" />
        <Bean
          pour
          bodyClassName="fill-caramel"
          cutClassName="fill-white"
          className="absolute -z-10 rotate-[14deg] max-lg:-top-6 max-lg:right-[4%] max-lg:h-64 lg:top-[17%] lg:left-1/2 lg:h-[72%] lg:-translate-x-1/2"
        />
        <Link href="/" className="inline-block outline-offset-8">
          <Logo reversed custom={logo} priority className="w-44" />
        </Link>
      </div>
      <main className="flex items-center px-[max(5vw,1.25rem)] py-14">
        <div className="mx-auto w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
