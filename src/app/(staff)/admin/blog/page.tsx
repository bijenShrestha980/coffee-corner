import type { Metadata } from "next";

import { ArticleList } from "@/features/admin/screens/articles";
import type { SearchParams } from "@/server/admin/query";

export const metadata: Metadata = { title: "Blog" };

export default function BlogPage({ searchParams }: { searchParams: SearchParams }) {
  return <ArticleList kind="blog" searchParams={searchParams} />;
}
