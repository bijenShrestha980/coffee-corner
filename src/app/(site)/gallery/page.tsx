import { EmptyState } from "@/components/site/empty-state";
import { PageHead } from "@/components/site/page-head";
import { ButtonLink } from "@/components/ui/button-link";
import { GalleryGrid } from "@/features/gallery/gallery-grid";
import { uniqueFilters } from "@/lib/filters";
import { listGallery } from "@/server/content/gallery";
import { pageMetadata } from "@/server/content/metadata";

export const revalidate = 300;
export const generateMetadata = () => pageMetadata("gallery", { title: "Gallery", description: "Training sessions, coffee, students and events at Coffee Corner in Chabahil, Kathmandu." });

export default async function GalleryPage() {
  const photos = await listGallery();
  return (
    <>
      <PageHead title="Gallery" lead={photos.length > 0 ? "Training days, good coffee and the people who make it." : undefined} />
      {photos.length === 0 ? (
        <EmptyState title="Photos are on their way">
          <p>Until then, the best way to see the school is to visit.</p>
          <ButtonLink tone="dark" href="/book" className="mt-7">
            Book a visit
          </ButtonLink>
        </EmptyState>
      ) : (
        <section className="gutter bg-espresso pb-[clamp(4.5rem,9.5vw,9rem)] text-white">
          <GalleryGrid photos={photos} filters={uniqueFilters(photos.map(({ category }) => category))} />
        </section>
      )}
    </>
  );
}
