import type { Metadata } from "next";

import { requireStaffPage } from "@/auth/staff";
import { MediaLibrary } from "@/features/admin/components/media-library";
import { AdminHead, Filters, Nothing, Pagination } from "@/features/admin/components/page-parts";
import { listMedia, mediaPageSize } from "@/server/admin/media";
import { readPage, readQuery, type SearchParams } from "@/server/admin/query";

export const metadata: Metadata = { title: "Image library" };

export default async function MediaPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaffPage("media.manage");
  const { q, page: pageValue } = await readQuery(searchParams, ["q", "page"]);
  const page = readPage(pageValue);
  const { images, total } = await listMedia({ q, page });
  return (
    <>
      <AdminHead title="Image library" />
      <Filters action="/admin/media" search="Search file name or description" values={{ q }} />
      <MediaLibrary images={images} />
      {images.length === 0 && <Nothing>{q ? "No image matches that search." : "The library is empty. JPEG, PNG, WebP and AVIF images up to 10 MB work."}</Nothing>}
      <Pagination path="/admin/media" page={page} total={total} size={mediaPageSize} values={{ q }} />
    </>
  );
}
