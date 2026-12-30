import { ArrowDown, ArrowUp, ExternalLink, Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { requireStaffPage } from "@/auth/staff";
import { AdminLink } from "@/components/ui/admin-button";
import { Notice } from "@/components/ui/field";
import { AdminHead, cellLink, Filters, Nothing, PublishBadge, Table } from "@/features/admin/components/page-parts";
import { Move, RecordManager } from "@/features/admin/components/record-manager";
import { TrashButton, TrashTools } from "@/features/admin/components/trash-tools";
import { ContentForm } from "@/features/admin/form/connected-forms";
import { categoryFields, courseFields, courseSections } from "@/features/admin/form/sets";
import { getCourseForStaff, listCategories, listCoursesForStaff, listInstructorsForStaff, loadPhotos } from "@/server/admin/content";
import { readQuery, type SearchParams } from "@/server/admin/query";
import { categoryRow } from "./articles";
import { Tabs } from "@/features/admin/components/tabs";

const path = "/admin/courses";

const CourseTabs = ({ current }: { current: string }) => (
  <Tabs
    label="Courses"
    current={current}
    items={[
      { label: "Courses", href: path },
      { label: "Categories", href: `${path}/categories` },
      { label: "Trash", href: `${path}?view=trash` },
    ]}
  />
);

export async function CourseList({ searchParams }: { searchParams: SearchParams }) {
  await requireStaffPage("courses.manage");
  const filters = await readQuery(searchParams, ["q", "status", "category", "view"]);
  const inTrash = filters.view === "trash";
  const filtered = Boolean(filters.q || filters.status || filters.category);
  const [courses, categories] = await Promise.all([listCoursesForStaff(filters), listCategories("course")]);
  return (
    <>
      <AdminHead title="Courses">
        <AdminLink look="primary" href={`${path}/new`}>
          <Plus aria-hidden="true" />
          Add course
        </AdminLink>
      </AdminHead>
      <CourseTabs current={inTrash ? `${path}?view=trash` : path} />
      <Filters
        action={path}
        search="Search title or text"
        values={{ q: filters.q, status: filters.status, category: filters.category }}
        keep={{ view: filters.view }}
        filters={[
          { name: "status", label: "Status", all: "Any status", options: [{ value: "draft", label: "Draft" }, { value: "published", label: "Published" }, { value: "archived", label: "Archived" }] },
          ...(categories.length > 0 ? [{ name: "category", label: "Category", all: "Any category", options: categories.map(({ slug, name }) => ({ value: slug, label: name })) }] : []),
        ]}
      />
      {courses.length === 0 ? (
        <Nothing>{filtered ? "No course matches these filters." : inTrash ? "The trash is empty." : "There are no courses yet."}</Nothing>
      ) : (
        <Table label="Courses" head={["Title", "Status", "Category", inTrash ? "Actions" : filtered ? "Homepage" : "Order"]}>
          {courses.map((course, i) => (
            <tr key={course.id}>
              <td className="max-w-[26rem] break-words">
                {inTrash ? (
                  course.title
                ) : (
                  <Link href={`${path}/${course.id}`} className={cellLink}>
                    {course.title}
                  </Link>
                )}
                {course.isFeatured && !inTrash && <span className="block text-espresso-700">Featured on the homepage</span>}
              </td>
              <td>
                <PublishBadge status={course.status} publishedAt={course.publishedAt} />
              </td>
              <td>{course.category ?? ""}</td>
              <td>
                {inTrash ? (
                  <TrashTools kind="course" id={course.id} title={course.title} />
                ) : filtered ? (
                  course.isFeatured ? "Featured" : ""
                ) : (
                  <div className="-mt-2.5 -ml-2.5 flex flex-wrap">
                    <Move kind="course" row={course} direction="up" disabled={i === 0}>
                      <ArrowUp aria-hidden="true" />
                    </Move>
                    <Move kind="course" row={course} direction="down" disabled={i === courses.length - 1}>
                      <ArrowDown aria-hidden="true" />
                    </Move>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}

/** Adds a new course when there is no `params`. */
export async function CourseEditor({ params, searchParams }: { params?: Promise<{ id: string }>; searchParams?: SearchParams }) {
  await requireStaffPage("courses.manage");
  let course: Awaited<ReturnType<typeof getCourseForStaff>> = null;
  if (params) {
    const { success, data: id } = z.uuid().safeParse((await params).id);
    course = success ? await getCourseForStaff(id) : null;
    if (!course || course.deletedAt) notFound();
  }
  const [categories, instructors, photos] = await Promise.all([listCategories("course"), listInstructorsForStaff(), loadPhotos([course?.coverId ?? null, ...(course?.imageIds ?? [])])]);
  const created = searchParams && (await searchParams).created === "1";
  const options = (list: { id: string; name: string }[]) => list.map(({ id, name }) => ({ value: id, label: name }));
  return (
    <>
      <AdminHead title={course?.title ?? "New course"} crumbs={[{ label: "Courses", href: path }]}>
        {course?.status === "published" && (
          <AdminLink href={`/courses/${course.slug}`} target="_blank">
            <ExternalLink aria-hidden="true" />
            See it on the website
          </AdminLink>
        )}
      </AdminHead>
      {created && (
        <div className="mb-8">
          <Notice tone="success">Saved. You can keep working on it here.</Notice>
        </div>
      )}
      <ContentForm
        kind="course"
        id={course?.id ?? null}
        path={path}
        fields={courseFields({ categories: options(categories), instructors: options(instructors) })}
        sections={courseSections}
        photos={photos}
        values={
          course
            ? {
                title: course.title,
                slug: course.slug,
                summary: course.summary,
                description: course.description,
                curriculum: course.curriculum,
                outcomes: course.outcomes,
                requirements: course.requirements,
                imageIds: course.imageIds,
                status: course.status,
                isFeatured: course.isFeatured,
                coverId: course.coverId,
                categoryId: course.categoryId,
                level: course.level,
                duration: course.duration,
                schedule: course.schedule,
                instructorIds: course.instructorIds,
                seoTitle: course.seoTitle,
                seoDescription: course.seoDescription,
              }
            : { status: "draft" }
        }
      >
        {course && <TrashButton kind="course" id={course.id} title={course.title} goTo={path} />}
      </ContentForm>
    </>
  );
}

export async function CourseCategories() {
  await requireStaffPage("courses.manage");
  const categories = await listCategories("course");
  return (
    <>
      <AdminHead title="Categories" crumbs={[{ label: "Courses", href: path }]} />
      <CourseTabs current={`${path}/categories`} />
      <RecordManager kind="courseCategory" ordered fields={categoryFields} empty="There are no categories yet. Visitors can filter courses by them." rows={categories.map(categoryRow)} />
    </>
  );
}
