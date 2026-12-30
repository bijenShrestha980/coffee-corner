import type { Metadata } from "next";

import { ArticleEditor } from "@/features/admin/screens/articles";

export const metadata: Metadata = { title: "New news post" };

export default function NewNewsPage() {
  return <ArticleEditor kind="news" />;
}
