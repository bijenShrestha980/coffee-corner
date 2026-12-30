import { notFound } from "next/navigation";

import { PageHead } from "@/components/site/page-head";
import { RichText } from "@/components/site/rich-text";
import { formatDate } from "@/lib/dates";
import { getPageContent } from "@/server/content/pages";
import { cleanRichText } from "@/server/rich-text";

export async function LegalPage({ page }: { page: "privacy" | "terms" }) {
  const { document } = await getPageContent(page);
  if (!document) notFound();
  return (
    <>
      <PageHead title={document.title} />
      <section className="gutter section">
        <p className="mb-10 text-espresso-700">Last updated {formatDate(document.updatedOn)}</p>
        <RichText cleanHtml={cleanRichText(document.body)} />
      </section>
    </>
  );
}
