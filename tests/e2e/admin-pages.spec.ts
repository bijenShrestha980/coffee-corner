import { expect, test } from "@playwright/test";

import { adminPages, checkAccessibility, collectErrors, openAdmin } from "./staff-helpers";

for (const [i, group] of adminPages.entries()) {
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
      if (project.name !== "desktop") continue;
      const size = page.viewportSize()!;
      for (const width of [768, 1024, 1280]) {
        await page.setViewportSize({ width, height: size.height });
        const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (extra > 0) problems.push(`${address} is ${extra}px too wide at ${width}px`);
      }
      await page.setViewportSize(size);
    }
    expect(problems).toEqual([]);
    expect(errors).toEqual([]);
  });
}
