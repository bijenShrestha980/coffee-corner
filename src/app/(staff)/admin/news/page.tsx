import type { Metadata } from "next";

import { ArticleList } from "@/features/admin/screens/articles";
import type { SearchParams } from "@/server/admin/query";

export const metadata: Metadata = { title: "News" };

export default function NewsPage({ searchParams }: { searchParams: SearchParams }) {
  return <ArticleList kind="news" searchParams={searchParams} />;
}
