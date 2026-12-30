import type { Metadata } from "next";

import { requireStaffPage } from "@/auth/staff";
import { AdminHead } from "@/features/admin/components/page-parts";
import { RecordManager } from "@/features/admin/components/record-manager";
import { Tabs } from "@/features/admin/components/tabs";
import { instructorFields } from "@/features/admin/form/sets";
import { listInstructorsForStaff } from "@/server/admin/content";
import { readQuery, type SearchParams } from "@/server/admin/query";

export const metadata: Metadata = { title: "Instructors" };

const path = "/admin/instructors";

export default async function InstructorsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaffPage("courses.manage");
  const { view } = await readQuery(searchParams, ["view"]);
  const inTrash = view === "trash";
  const people = await listInstructorsForStaff(view);
  return (
    <>
      <AdminHead title="Instructors" />
      <Tabs
        label="Instructors"
        current={inTrash ? `${path}?view=trash` : path}
        items={[
          { label: "Instructors", href: path },
          { label: "Trash", href: `${path}?view=trash` },
        ]}
      />
      <RecordManager
        // A new key, so that an open dialog does not carry over to the other list.
        key={view}
        kind="instructor"
        ordered
        trash
        inTrash={inTrash}
        fields={instructorFields}
        defaults={{ isVisible: true }}
        photos={Object.fromEntries(people.flatMap(({ photoId, photo }) => (photoId && photo ? [[photoId, photo]] : [])))}
        empty="There are no instructors yet. They appear on the About page and on their courses."
        rows={people.map((person) => ({
          id: person.id,
          title: person.name,
          detail: person.jobTitle,
          photo: person.photo,
          note: person.isVisible ? undefined : "hidden",
          values: { name: person.name, jobTitle: person.jobTitle, bio: person.bio, photoId: person.photoId, isVisible: person.isVisible },
        }))}
      />
    </>
  );
}
