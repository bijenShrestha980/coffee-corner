import type { Metadata } from "next";

import { requireStaffPage } from "@/auth/staff";
import { AdminHead } from "@/features/admin/components/page-parts";
import { RecordManager } from "@/features/admin/components/record-manager";
import { TestimonialTabs } from "@/features/admin/components/testimonial-tabs";
import { statisticFields } from "@/features/admin/form/sets";
import { listStatisticsForStaff } from "@/server/admin/content";

export const metadata: Metadata = { title: "Statistics" };

export default async function StatisticsPage() {
  await requireStaffPage("testimonials.manage");
  const numbers = await listStatisticsForStaff();
  return (
    <>
      <AdminHead title="Statistics" />
      <TestimonialTabs current="/admin/testimonials/statistics" />
      <RecordManager
        kind="statistic"
        ordered
        fields={statisticFields}
        defaults={{ isVisible: true }}
        empty="There are no statistics yet. The homepage shows up to four."
        rows={numbers.map(({ id, label, value, suffix, isVisible }) => ({ id, title: `${value.toLocaleString("en")}${suffix ?? ""} ${label}`, note: isVisible ? undefined : "hidden", values: { label, value, suffix, isVisible } }))}
      />
    </>
  );
}
