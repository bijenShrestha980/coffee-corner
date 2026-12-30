import type { Metadata } from "next";

import { ArticleEditor } from "@/features/admin/screens/articles";
import type { SearchParams } from "@/server/admin/query";

export const metadata: Metadata = { title: "Edit news post" };

export default function EditNewsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  return <ArticleEditor kind="news" params={params} searchParams={searchParams} />;
}
