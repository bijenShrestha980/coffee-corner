import { expect, test } from "@playwright/test";

import { checkAccessibility, collectErrors, openAdmin } from "./staff-helpers";

const pages = [
  ["", "appointments?view=calendar", "courses?view=trash", "testimonials/statistics", "blog/new", "news/new", "pages/about", "users/roles", "settings/footer", "settings/notifications"],
  ["inquiries", "appointments/availability", "courses/categories", "gallery", "blog/categories", "news/categories", "pages/privacy", "settings/general", "settings/appointments", "activity"],
  ["inquiries?view=archived", "courses", "instructors", "gallery/categories", "blog/tags", "pages", "media", "settings/contact", "settings/seo", "notifications"],
  ["appointments", "courses/new", "testimonials", "blog", "news", "pages/home", "users", "settings/hours", "settings/email", "account"],
];
for (const [i, group] of pages.entries()) {
  test(`every admin page is accessible, error-free and fits the screen, part ${i + 1}`, async ({ page }, { project }) => {
    test.setTimeout(120_000); // the accessibility scan needs over a second for each page
    const errors = collectErrors(page);
    const problems: string[] = [];
    await openAdmin(page, project.name, "/admin");
    for (const address of group) {
      const response = await page.goto(`/admin/${address}`);
      expect(response?.status(), address).toBe(200);
      await expect(page.getByRole("heading", { level: 1 }), address).toHaveCount(1);
      if (/new$/.test(address)) await expect(page.getByRole("button", { name: "Bold" })).toBeVisible();
      await checkAccessibility(page);
      // Phones zoom out when something sticks out, so the screen itself is the measure.
      const extra = (await page.evaluate(() => document.documentElement.scrollWidth)) - page.viewportSize()!.width;
      if (extra > 0) problems.push(`${address} is ${extra}px too wide`);
    }
    expect(problems).toEqual([]);
    expect(errors).toEqual([]);
  });
}
