import type { Metadata } from "next";

import { CourseEditor } from "@/features/admin/screens/courses";
import type { SearchParams } from "@/server/admin/query";

export const metadata: Metadata = { title: "Edit course" };

export default function EditCoursePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  return <CourseEditor params={params} searchParams={searchParams} />;
}
