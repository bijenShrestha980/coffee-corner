import { Tabs } from "./tabs";

export function TestimonialTabs({ current }: { current: string }) {
  return (
    <Tabs
      label="Testimonials and statistics"
      current={current}
      items={[
        { label: "Testimonials", href: "/admin/testimonials" },
        { label: "Statistics", href: "/admin/testimonials/statistics" },
      ]}
    />
  );
}
