import type { Metadata } from "next";

import { ArticleEditor } from "@/features/admin/screens/articles";
import type { SearchParams } from "@/server/admin/query";

export const metadata: Metadata = { title: "Edit blog post" };

export default function EditBlogPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  return <ArticleEditor kind="blog" params={params} searchParams={searchParams} />;
}
