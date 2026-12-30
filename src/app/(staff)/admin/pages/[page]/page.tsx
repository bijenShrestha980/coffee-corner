import { ChevronDown, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { requireStaffPage } from "@/auth/staff";
import { AdminLink } from "@/components/ui/admin-button";
import { AdminHead, Badge } from "@/features/admin/components/page-parts";
import { SectionForm } from "@/features/admin/form/connected-forms";
import type { Field } from "@/features/admin/form/fields";
import { pageForms } from "@/features/admin/form/sets";
import { formatDateTime } from "@/lib/dates";
import { getEditablePage, isPageKey } from "@/server/admin/site";

export const metadata: Metadata = { title: "Edit page" };

const visible: Field = { kind: "switch", label: "Show this section on the website" };

export default async function EditPagePage({ params }: { params: Promise<{ page: string }> }) {
  await requireStaffPage("pages.manage");
  const { page } = await params;
  if (!isPageKey(page)) notFound();
  const { title, path, sections: forms } = pageForms[page];
  const sections = await getEditablePage(page);
  return (
    <>
      <AdminHead title={title} crumbs={[{ label: "Pages", href: "/admin/pages" }]}>
        <AdminLink href={path} target="_blank">
          <ExternalLink aria-hidden="true" />
          See it on the website
        </AdminLink>
      </AdminHead>
      <div className="border-t border-espresso-200">
        {sections.map(({ section, content, isVisible, updatedAt, editor }) => {
          const form = forms[section];
          if (!form) return null;
          return (
            // One open section at a time keeps long pages manageable. A single section starts open.
            <details key={section} name="page-section" open={sections.length === 1} className="group border-b border-espresso-200">
              <summary className="flex cursor-pointer list-none items-center gap-4 py-4 -outline-offset-3 hover:bg-caramel-100 [&::-webkit-details-marker]:hidden">
                <ChevronDown aria-hidden="true" className="size-5 shrink-0 -rotate-90 transition-transform group-open:rotate-0" />
                <h2 className="text-lg">{form.title}</h2>
                {content === null ? <Badge tone="attention">Not written yet</Badge> : !isVisible && <Badge>Hidden</Badge>}
                {updatedAt && (
                  <span className="ml-auto hidden pr-3 text-sm text-espresso-700 sm:block">
                    Changed {formatDateTime(updatedAt)}
                    {editor && ` by ${editor}`}
                  </span>
                )}
              </summary>
              <div className="max-w-3xl pt-2 pb-8 sm:pl-9">
                {form.hint && <p className="mb-6 text-espresso-700">{form.hint}</p>}
                <SectionForm page={page} section={section} fields={{ ...form.fields, isVisible: visible }} values={{ ...content, isVisible }} />
              </div>
            </details>
          );
        })}
      </div>
    </>
  );
}
