import type { Metadata } from "next";

import { CourseEditor } from "@/features/admin/screens/courses";

export const metadata: Metadata = { title: "New course" };

export default function NewCoursePage() {
  return <CourseEditor />;
}
