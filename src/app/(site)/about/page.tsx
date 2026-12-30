import Image from "next/image";

import { BeanImage } from "@/components/brand/bean-image";
import { PageHead } from "@/components/site/page-head";
import { Paragraphs } from "@/components/site/rich-text";
import type { AboutContent } from "@/features/about/schema";
import { Closing } from "@/features/home/sections/closing";
import { cn } from "@/lib/cn";
import { listInstructors } from "@/server/content/courses";
import { pageMetadata } from "@/server/content/metadata";
import { getPageContent } from "@/server/content/pages";

export const revalidate = 300;
export const generateMetadata = () => pageMetadata("about", {
  title: "About",
  description: "Coffee Corner is a café and barista school in Chabahil, Kathmandu. See how we teach and who you will learn from.",
});

export default async function AboutPage() {
  const [content, instructors] = await Promise.all([getPageContent("about"), listInstructors()]);
  const { intro, story, philosophy, mission, history, facilities, closing } = content;
  return (
    <>
      <PageHead title={intro?.title ?? "About Coffee Corner"} lead={intro?.intro} />
      {story && <TextSection {...story} />}

      {philosophy && (
        <section className="gutter section bg-caramel-100">
          <div className="grid gap-x-[7vw] gap-y-12 lg:grid-cols-[1fr_1.3fr]">
            <div className="lg:sticky lg:top-32 lg:self-start">
              <h2 className="reveal-heading text-display">{philosophy.title}</h2>
              <p className="mt-6 max-w-[36ch] text-lead">{philosophy.body}</p>
            </div>
            <ul className="grid gap-12">
              {philosophy.points.map((point) => (
                <li key={point.title} className="reveal">
                  <h3 className="text-title text-caramel">{point.title}</h3>
                  <p className="mt-2 max-w-[48ch] text-lead">{point.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {mission && (
        <section className="gutter section bg-espresso text-white">
          <dl className="grid gap-x-[7vw] gap-y-14 lg:grid-cols-2">
            {(["mission", "vision"] as const).map((key) => (
              <div key={key}>
                <dt className="text-lead text-caramel-200">{key === "mission" ? "Our mission" : "Our vision"}</dt>
                <dd className="mt-4 text-[clamp(1.4rem,2.4vw,2.2rem)] leading-snug font-medium tracking-[-0.025em]">{mission[key]}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {history && <TextSection {...history} flip />}
      {facilities && <TextSection {...facilities} />}

      {instructors.length > 0 && (
        <section className="gutter section">
          <h2 className="reveal-heading text-display">{content.instructors?.title ?? "Instructors"}</h2>
          {content.instructors?.body && <p className="mt-6 max-w-[52ch] text-lead">{content.instructors.body}</p>}
          <ul className="mt-14 grid gap-x-[5vw] gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {instructors.map((person) => (
              <li key={person.id} className="reveal">
                <BeanImage image={person.photo && { ...person.photo, alt: person.photo.alt || person.name }} sizes="14rem" className="w-44" />
                <h3 className="mt-6 text-title">{person.name}</h3>
                <p className="text-caramel">{person.jobTitle}</p>
                {person.bio && <p className="mt-3 max-w-[42ch]">{person.bio}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {closing && <Closing content={closing} />}
    </>
  );
}

function TextSection({ title, body, photo, flip }: NonNullable<AboutContent["story"]> & { flip?: boolean }) {
  return (
    <section className="gutter section overflow-clip">
      <div className={cn("grid items-center gap-x-[7vw] gap-y-12", photo && "lg:grid-cols-2")}>
        <div className={cn(flip && photo && "lg:order-2")}>
          <h2 className="reveal-heading max-w-[12em] text-display">{title}</h2>
          <Paragraphs text={body} className="mt-8 max-w-[54ch] text-lead" />
        </div>
        {photo && (
          <div className="relative aspect-[4/5] overflow-hidden bg-caramel-200 max-lg:aspect-[4/3]">
            <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 1024px) 45vw, 90vw" className="parallax scale-[1.2] object-cover" />
          </div>
        )}
      </div>
    </section>
  );
}
