import Link from "next/link";

import { BeanImage } from "@/components/brand/bean-image";
import { EmptyState } from "@/components/site/empty-state";
import { FilterList } from "@/components/site/filter-list";
import { PageHead } from "@/components/site/page-head";
import { ButtonLink } from "@/components/ui/button-link";
import { courseFacts } from "@/features/courses/labels";
import { uniqueFilters } from "@/lib/filters";
import { type CourseSummary, listCourses } from "@/server/content/courses";
import { pageMetadata } from "@/server/content/metadata";

export const revalidate = 300;
export const generateMetadata = () => pageMetadata("courses", {
  title: "Courses",
  description: "Barista training at Coffee Corner in Chabahil, Kathmandu: espresso, milk and latte art, taught at the machine.",
});

export default async function CoursesPage() {
  const courses = await listCourses();
  return (
    <>
      <PageHead title="Courses" lead="Learn at the machine, with someone beside you. Pick a course to see what it covers." tone="caramel" />
      {courses.length === 0 ? (
        <EmptyState title="Course details are on their way">
          <p>Tell us what you would like to learn and we will let you know what is available.</p>
          <ButtonLink tone="dark" href="/contact" className="mt-7">
            Ask about courses
          </ButtonLink>
        </EmptyState>
      ) : (
        <section className="gutter section">
          <FilterList
            label="Filter courses"
            filters={uniqueFilters(courses.map(({ category }) => category))}
            items={courses.map((course) => ({ id: course.id, filters: course.category ? [course.category.slug] : [], node: <CourseRow course={course} /> }))}
            className="grid gap-y-20"
          />
        </section>
      )}
    </>
  );
}

function CourseRow({ course }: { course: CourseSummary }) {
  const facts = courseFacts(course);
  return (
    <article className="reveal group relative grid items-center gap-x-[7vw] gap-y-8 sm:grid-cols-[minmax(9rem,17rem)_1fr]">
      <BeanImage image={course.cover} sizes="(min-width: 640px) 17rem, 60vw" className="w-[min(100%,17rem)] transition-transform duration-500 ease-pour group-hover:rotate-[5deg] max-sm:w-44" />
      <div>
        <h2 className="text-[clamp(1.9rem,3.8vw,3.4rem)] leading-[1.05] tracking-[-0.035em]">
          <Link href={`/courses/${course.slug}`} className="decoration-2 underline-offset-[0.15em] after:absolute after:inset-0 group-hover:underline">
            {course.title}
          </Link>
        </h2>
        {facts && <p className="mt-3 font-medium text-caramel">{facts}</p>}
        <p className="mt-4 max-w-[52ch] text-lead">{course.summary}</p>
      </div>
    </article>
  );
}
