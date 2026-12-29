/**
 * The permission names that code may check, with the roles that hold them at first.
 * The live grants are in the database (role_permissions). `pnpm db:migrate` adds new entries from here
 * without undoing changes staff have made.
 */
export const permissionCatalogue = {
  "blog.manage": { description: "Write and publish blog posts", roles: ["admin", "editor"] },
  "news.manage": { description: "Write and publish news", roles: ["admin", "editor"] },
  "gallery.manage": { description: "Arrange the photo gallery", roles: ["admin", "editor"] },
  "media.manage": { description: "Upload and delete images", roles: ["admin", "editor"] },
  "courses.manage": { description: "Manage courses, categories and instructors", roles: ["admin"] },
  "testimonials.manage": { description: "Manage testimonials and statistics", roles: ["admin"] },
  "pages.manage": { description: "Edit homepage, About and legal page content", roles: ["admin"] },
  "inquiries.manage": { description: "Read and answer enquiries", roles: ["admin"] },
  "appointments.manage": { description: "Manage appointments and availability", roles: ["admin"] },
  "settings.manage": { description: "Edit contact details, hours and appointment settings", roles: ["admin"] },
  "system.manage": { description: "Edit email, notification and SEO settings", roles: [] },
  "users.manage": { description: "Invite staff, change roles and disable accounts", roles: [] },
  "activity.view": { description: "Read the activity log", roles: [] },
} as const satisfies Record<string, { description: string; roles: readonly ("admin" | "editor")[] }>;

export type Permission = keyof typeof permissionCatalogue;
export const allPermissions = Object.keys(permissionCatalogue) as Permission[];

export const roleCatalogue = {
  super_admin: { name: "Super Admin", description: "Full access, including staff accounts and system settings" },
  admin: { name: "Admin", description: "Manages content, enquiries and appointments" },
  editor: { name: "Editor", description: "Manages the blog, news, gallery and images" },
} as const;

export type Role = keyof typeof roleCatalogue;
export const allRoles = Object.keys(roleCatalogue) as Role[];
