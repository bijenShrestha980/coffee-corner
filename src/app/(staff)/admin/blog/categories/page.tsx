import type { Metadata } from "next";

import { ArticleCategories } from "@/features/admin/screens/articles";

export const metadata: Metadata = { title: "Blog categories" };

export default function BlogCategoriesPage() {
  return <ArticleCategories kind="blog" />;
}
