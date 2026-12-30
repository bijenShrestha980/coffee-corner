import type { Permission } from "@/auth/permissions";

export type NavItem = { label: string; href: string; permission?: Permission | Permission[] };

/** The admin menu. Items are left out when the person's role does not include them; the pages check again. */
export const adminNavigation: { label: string; items: NavItem[] }[] = [
  {
    label: "Daily work",
    items: [
      { label: "Overview", href: "/admin" },
      { label: "Enquiries", href: "/admin/inquiries", permission: "inquiries.manage" },
      { label: "Appointments", href: "/admin/appointments", permission: "appointments.manage" },
    ],
  },
  {
    label: "Website",
    items: [
      { label: "Courses", href: "/admin/courses", permission: "courses.manage" },
      { label: "Instructors", href: "/admin/instructors", permission: "courses.manage" },
      { label: "Testimonials", href: "/admin/testimonials", permission: "testimonials.manage" },
      { label: "Gallery", href: "/admin/gallery", permission: "gallery.manage" },
      { label: "Blog", href: "/admin/blog", permission: "blog.manage" },
      { label: "News", href: "/admin/news", permission: "news.manage" },
      { label: "Pages", href: "/admin/pages", permission: "pages.manage" },
      { label: "Image library", href: "/admin/media", permission: "media.manage" },
    ],
  },
  {
    label: "Administration",
    items: [
      { label: "Settings", href: "/admin/settings", permission: ["settings.manage", "system.manage"] },
      { label: "Staff", href: "/admin/users", permission: "users.manage" },
      { label: "Activity", href: "/admin/activity", permission: "activity.view" },
    ],
  },
];

export function navigationFor(permissions: ReadonlySet<string>) {
  const allowed = ({ permission }: NavItem) => !permission || [permission].flat().some((key) => permissions.has(key));
  return adminNavigation.map(({ label, items }) => ({ label, items: items.filter(allowed).map(({ label, href }) => ({ label, href })) })).filter(({ items }) => items.length > 0);
}
