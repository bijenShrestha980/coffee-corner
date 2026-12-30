import { Tabs } from "./tabs";

export function StaffTabs({ current }: { current: string }) {
  return (
    <Tabs
      label="Staff"
      current={current}
      items={[
        { label: "People", href: "/admin/users" },
        { label: "Roles", href: "/admin/users/roles" },
      ]}
    />
  );
}
