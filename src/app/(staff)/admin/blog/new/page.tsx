import type { Metadata } from "next";

import { ArticleEditor } from "@/features/admin/screens/articles";

export const metadata: Metadata = { title: "New blog post" };

export default function NewBlogPage() {
  return <ArticleEditor kind="blog" />;
}
