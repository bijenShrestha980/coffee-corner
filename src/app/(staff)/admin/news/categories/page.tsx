import type { Metadata } from "next";

import { ArticleCategories } from "@/features/admin/screens/articles";

export const metadata: Metadata = { title: "News categories" };

export default function NewsCategoriesPage() {
  return <ArticleCategories kind="news" />;
}
