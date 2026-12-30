import type { Metadata } from "next";

import { requireStaffPage } from "@/auth/staff";
import { GalleryTabs } from "@/features/admin/components/gallery-tabs";
import { AdminHead } from "@/features/admin/components/page-parts";
import { RecordManager } from "@/features/admin/components/record-manager";
import { categoryFields } from "@/features/admin/form/sets";
import { categoryRow } from "@/features/admin/screens/articles";
import { listCategories } from "@/server/admin/content";

export const metadata: Metadata = { title: "Gallery categories" };

export default async function GalleryCategoriesPage() {
  await requireStaffPage("gallery.manage");
  const categories = await listCategories("gallery");
  return (
    <>
      <AdminHead title="Categories" crumbs={[{ label: "Gallery", href: "/admin/gallery" }]} />
      <GalleryTabs current="/admin/gallery/categories" />
      <RecordManager kind="galleryCategory" ordered fields={categoryFields} empty="There are no categories yet. Visitors can filter photos by them." rows={categories.map(categoryRow)} />
    </>
  );
}
