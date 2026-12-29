import Link from "next/link";

import { BeanImage } from "@/components/brand/bean-image";
import { TextLink } from "@/components/ui/button-link";

import type { CoursePreview } from "../types";

export function Courses({ courses }: { courses: CoursePreview[] }) {
  if (courses.length === 0) return null;
  return (
    <section className="gutter section">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <h2 className="reveal-heading text-display">Courses</h2>
        <TextLink href="/courses" className="font-semibold text-caramel">
          See all courses
        </TextLink>
      </div>
      <ul className="mt-14 grid gap-x-[5vw] gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((course) => (
          <li key={course.slug} className="reveal group relative lg:even:mt-24">
            <BeanImage
              image={course.cover}
              sizes="(min-width: 1024px) 24vw, (min-width: 640px) 40vw, 70vw"
              className="w-[min(78%,19rem)] transition-transform duration-500 ease-pour group-hover:rotate-[5deg]"
            />
            <h3 className="mt-7 text-title">
              <Link href={`/courses/${course.slug}`} className="underline-offset-4 after:absolute after:inset-0 group-hover:underline">
                {course.title}
              </Link>
            </h3>
            {course.duration && <p className="mt-1 text-caramel">{course.duration}</p>}
            <p className="mt-3 max-w-[38ch]">{course.summary}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
