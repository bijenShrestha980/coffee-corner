import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { cache } from "react";

import { BeanImage } from "@/components/brand/bean-image";
import { RiseText } from "@/components/motion/rise-text";
import { JsonLd } from "@/components/site/json-ld";
import { RichText } from "@/components/site/rich-text";
import { ButtonLink, TextLink } from "@/components/ui/button-link";
import { env } from "@/env";
import { levelLabels } from "@/features/courses/labels";
import { getCourse, listCourseOptions } from "@/server/content/courses";
import { shareTags } from "@/server/content/metadata";
import { getSiteSettings } from "@/server/content/site";

export const revalidate = 300;
const loadCourse = cache(getCourse);

export async function generateStaticParams() {
  return (await listCourseOptions()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const course = await loadCourse((await params).slug);
  if (!course) return { title: "Page not found" };
  const title = course.seoTitle ?? course.title;
  const description = course.seoDescription ?? course.summary;
  return { title, description, openGraph: await shareTags({ title, description, image: course.cover?.src }) };
}

export default async function CoursePage({ params }: PageProps<"/courses/[slug]">) {
  const [course, settings] = await Promise.all([loadCourse((await params).slug), getSiteSettings()]);
  if (!course) notFound();
  const enquire = `/contact?course=${course.slug}`;
  const facts = [
    { label: "Length", value: course.duration },
    { label: "Level", value: course.level && levelLabels[course.level] },
    { label: "Schedule", value: course.schedule },
  ].filter(({ value }) => value);

  return (
    <>
      <JsonLd
        data={{
          "@type": "Course",
          name: course.title,
          description: course.summary,
          url: `${env.BETTER_AUTH_URL}/courses/${course.slug}`,
          provider: { "@type": "EducationalOrganization", name: settings.name, url: env.BETTER_AUTH_URL },
        }}
      />
      <div className="gutter relative overflow-clip bg-espresso pt-[clamp(8.5rem,14vw,12rem)] pb-[clamp(3.5rem,7vw,6rem)] text-white">
        <div aria-hidden="true" className="contours absolute inset-0 text-espresso-800" />
        <div className="relative grid items-center gap-x-[6vw] gap-y-12 md:grid-cols-[1.5fr_1fr]">
          <div>
            <h1 className="max-w-[10em] text-display">
              <RiseText text={course.title} />
            </h1>
            <p className="rise-soft mt-6 max-w-[46ch] text-lead text-caramel-100">{course.summary}</p>
            <div className="rise-soft mt-9 flex flex-wrap items-center gap-x-8 gap-y-3">
              <ButtonLink href={enquire}>Ask about this course</ButtonLink>
              <TextLink href="/book">Visit the school first</TextLink>
            </div>
          </div>
          <BeanImage image={course.cover} sizes="(min-width: 768px) 30vw, 60vw" className="w-[min(60vw,20rem)] rotate-[8deg] justify-self-center" />
        </div>
      </div>

      {facts.length > 0 && (
        <dl className="gutter grid gap-x-12 gap-y-6 bg-caramel py-10 text-white sm:grid-cols-3">
          {facts.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd className="text-title font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <section className="gutter section grid gap-x-[7vw] gap-y-16 lg:grid-cols-[1.3fr_1fr]">
        <div>
          {course.description && <RichText cleanHtml={course.description} className="text-lead" />}
          {course.curriculum.length > 0 && (
            <>
              <h2 className="mt-16 text-[clamp(1.8rem,3vw,2.6rem)] leading-tight tracking-[-0.03em]">What the course covers</h2>
              <ol className="mt-6 border-b border-espresso-300">
                {course.curriculum.map((module) => (
                  <li key={module.title} className="border-t border-espresso-300 py-6">
                    <h3 className="text-title">{module.title}</h3>
                    {module.topics.length > 0 && (
                      <ul className="mt-2 list-disc space-y-1 pl-5 marker:text-caramel">
                        {module.topics.map((topic) => (
                          <li key={topic}>{topic}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
        {(course.outcomes.length > 0 || course.requirements.length > 0) && (
          <div className="space-y-12 self-start bg-caramel-100 p-[clamp(1.75rem,3.5vw,3rem)] lg:sticky lg:top-28">
            <PlainList title="After the course you can" items={course.outcomes} />
            <PlainList title="Before you start" items={course.requirements} />
          </div>
        )}
      </section>

      {course.images.length > 0 && (
        <ul className="flex flex-wrap gap-1">
          {course.images.map((image) => (
            <li key={image.src} className="relative h-[clamp(11rem,26vw,24rem)] grow basis-[max(9rem,30%)] overflow-hidden bg-caramel-200">
              <Image src={image.src} alt={image.alt} fill sizes="(min-width: 1024px) 33vw, 50vw" className="parallax scale-[1.2] object-cover" />
            </li>
          ))}
        </ul>
      )}

      {course.instructors.length > 0 && (
        <section className="gutter section">
          <h2 className="text-[clamp(1.8rem,3vw,2.6rem)] leading-tight tracking-[-0.03em]">Taught by</h2>
          <ul className="mt-10 grid gap-10 sm:grid-cols-2">
            {course.instructors.map((person) => (
              <li key={person.id} className="flex gap-6">
                <BeanImage image={person.photo && { ...person.photo, alt: person.photo.alt || person.name }} sizes="6rem" className="w-24 shrink-0 self-start" />
                <div>
                  <h3 className="text-title">{person.name}</h3>
                  <p className="text-caramel">{person.jobTitle}</p>
                  {person.bio && <p className="mt-2">{person.bio}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="gutter bg-caramel py-[clamp(4rem,8vw,7rem)] text-white">
        <h2 className="max-w-[14em] text-display">Want to join, or not sure yet?</h2>
        <p className="mt-6 max-w-[48ch] text-lead">Ask us about dates, places and anything else you need to know. We reply by email.</p>
        <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-3">
          <ButtonLink href={enquire}>Ask about this course</ButtonLink>
          <TextLink href="/courses">See all courses</TextLink>
        </div>
      </section>
    </>
  );
}

function PlainList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h2 className="text-title">{title}</h2>
      <ul className="mt-4 list-disc space-y-2.5 pl-5 marker:text-caramel">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
