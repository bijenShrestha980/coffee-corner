import type { Metadata } from "next";

import { requireStaffPage } from "@/auth/staff";
import { AddToGallery } from "@/features/admin/components/gallery-parts";
import { GalleryTabs } from "@/features/admin/components/gallery-tabs";
import { AdminHead, Filters } from "@/features/admin/components/page-parts";
import { RecordManager } from "@/features/admin/components/record-manager";
import { galleryFields } from "@/features/admin/form/sets";
import { listCategories, listGalleryForStaff } from "@/server/admin/content";
import { readQuery, type SearchParams } from "@/server/admin/query";

export const metadata: Metadata = { title: "Gallery" };

export default async function GalleryAdminPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaffPage("gallery.manage");
  const { category } = await readQuery(searchParams, ["category"]);
  const [images, categories] = await Promise.all([listGalleryForStaff(category), listCategories("gallery")]);
  const options = categories.map(({ id, name }) => ({ value: id, label: name }));
  return (
    <>
      <AdminHead title="Gallery" />
      <GalleryTabs current="/admin/gallery" />
      <AddToGallery key={category} categories={options} current={categories.find(({ slug }) => slug === category)?.id ?? null} />
      {categories.length > 0 && <Filters action="/admin/gallery" values={{ category }} filters={[{ name: "category", label: "Category", all: "All photos", options: categories.map(({ slug, name }) => ({ value: slug, label: name })) }]} />}
      <RecordManager
        kind="galleryImage"
        grid
        add={null}
        // Moving one step only makes sense while every photo is visible.
        ordered={!category}
        fields={galleryFields(options)}
        photos={Object.fromEntries(images.flatMap(({ mediaId, photo }) => (photo ? [[mediaId, photo]] : [])))}
        empty={category ? "This category has no photos yet." : "The gallery is empty. Add the first photos above."}
        rows={images.map((image) => ({
          id: image.id,
          title: image.caption ?? image.photo?.alt ?? "Photo",
          detail: image.category ?? undefined,
          note: image.isFeatured ? "homepage" : undefined,
          photo: image.photo,
          values: { mediaId: image.mediaId, caption: image.caption, categoryId: image.categoryId, isFeatured: image.isFeatured },
          deleteNote: "The image stays in the library.",
        }))}
      />
    </>
  );
}
