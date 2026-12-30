import type { Metadata } from "next";
import Link from "next/link";

import { requireStaffPage } from "@/auth/staff";
import { AdminHead, cellLink } from "@/features/admin/components/page-parts";
import { pageForms } from "@/features/admin/form/sets";

export const metadata: Metadata = { title: "Pages" };

export default async function PagesPage() {
  await requireStaffPage("pages.manage");
  return (
    <>
      <AdminHead title="Pages" />
      <ul className="border-t border-espresso-200">
        {Object.entries(pageForms).map(([key, { title, sections }]) => (
          <li key={key} className="border-b border-espresso-200 py-4">
            <Link href={`/admin/pages/${key}`} className={cellLink}>
              {title}
            </Link>
            <p className="text-[0.9375rem] text-espresso-700">
              {Object.values(sections)
                .map((section) => section.title)
                .join(", ")}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-6 max-w-[65ch] text-[0.9375rem] text-espresso-700">Courses, photos, instructors, testimonials, blog posts and news have their own places in the menu.</p>
    </>
  );
}
