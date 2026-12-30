import { Tabs } from "./tabs";

export function GalleryTabs({ current }: { current: string }) {
  return (
    <Tabs
      label="Gallery"
      current={current}
      items={[
        { label: "Photos", href: "/admin/gallery" },
        { label: "Categories", href: "/admin/gallery/categories" },
      ]}
    />
  );
}
