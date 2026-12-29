import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // Link prefetches for pages that arrive in Phase 4 return 404; everything else must be clean.
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("404")) errors.push(message.text());
  });
  return errors;
}

test("shows the headline and both actions without script errors", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Learn the craft of coffee." })).toBeVisible();
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: "Explore courses" })).toHaveAttribute("href", "/courses");
  await expect(main.getByRole("link", { name: "Book an appointment" }).first()).toHaveAttribute("href", "/book");
  await page.waitForTimeout(3500); // past the 3D handover
  expect(errors).toEqual([]);
});

test("never scrolls sideways", async ({ page }) => {
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/");
    const overflow = await page.evaluate(() => {
      window.scrollTo(200, 0);
      return Math.max(window.scrollX, document.documentElement.scrollWidth - window.innerWidth);
    });
    expect(overflow, `at ${width}px`).toBeLessThanOrEqual(0);
  }
});

test("the training story advances with scroll", async ({ page }) => {
  await page.goto("/");
  const story = page.locator("[data-story=scroll]");
  const at = async (fraction: number) => {
    await story.evaluate((node, f) => {
      const top = node.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + (node.clientHeight - window.innerHeight) * f, behavior: "instant" });
    }, fraction);
  };
  const opacity = (name: string) =>
    story.getByRole("heading", { name }).evaluate((node) => Number(getComputedStyle(node.parentElement as Element).opacity));

  await at(0.15);
  await expect.poll(() => opacity("Espresso preparation")).toBeGreaterThan(0.95);
  await at(0.5);
  await expect.poll(() => opacity("Milk steaming")).toBeGreaterThan(0.95);
  expect(await opacity("Espresso preparation")).toBeLessThan(0.05);
  await at(0.95);
  await expect.poll(() => opacity("Latte art")).toBeGreaterThan(0.95);
});

test("reduced motion shows the static story and no 3D", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("[data-story=scroll]")).toBeHidden();
  await expect(page.locator("[data-story=static]").getByRole("heading", { name: "Latte art" })).toBeVisible();
  await page.waitForTimeout(3000);
  await expect(page.locator("[data-scene]")).toHaveAttribute("data-scene", "flat");
  await expect(page.locator("[data-scene] canvas")).toHaveCount(0);
});

test("has no accessibility violations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
});

test("menu opens, traps focus and closes with Escape", async ({ page, isMobile }) => {
  test.skip(!isMobile, "The menu button only exists on small screens");
  await page.goto("/");
  const button = page.getByRole("button", { name: "Open menu" });
  await button.click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu.getByRole("link", { name: "Courses" })).toBeVisible();
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    // Focus may pass through the browser's own controls (body), but never reach the page behind.
    const escaped = await page.evaluate(() => document.activeElement !== document.body && !document.activeElement?.closest("dialog"));
    expect(escaped).toBe(false);
  }
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(button).toBeFocused();
});

test("unknown addresses get the branded 404, and the preview page is not public", async ({ page }) => {
  for (const path of ["/nothing-here", "/dev/home-preview"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "This page isn’t here" })).toBeVisible();
    await expect(page.getByRole("banner")).toHaveCount(1);
  }
});

test("visitors can pour, etch and empty the latte art cup", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const studio = page.locator("[data-studio]");
  const cup = studio.getByRole("img", { name: /cup of coffee/ });
  await cup.scrollIntoViewIfNeeded();
  const milk = () =>
    cup.evaluate((node) => {
      const canvas = node as HTMLCanvasElement;
      const data = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
      let white = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i]! > 250 && data[i + 2]! > 250) white++;
      return white / (data.length / 4);
    });

  await studio.getByRole("button", { name: "Show a heart" }).click();
  await expect.poll(milk).toBeGreaterThan(0.05);
  await studio.getByRole("button", { name: "Empty the cup" }).click();
  await expect.poll(milk).toBe(0);

  const box = (await cup.boundingBox())!;
  const point = (x: number, y: number) => [box.x + box.width * x, box.y + box.height * y] as const;
  await page.mouse.move(...point(0.35, 0.6));
  await page.mouse.down();
  await page.waitForTimeout(250);
  await page.mouse.move(...point(0.65, 0.5), { steps: 8 });
  await page.waitForTimeout(250);
  await page.mouse.up();
  const after = await milk();
  expect(after).toBeGreaterThan(0.01);
  await page.waitForTimeout(300);
  expect(await milk()).toBe(after); // pouring stops when the button is released
});

test("the hero animation can be paused", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Pause the coffee bean animation" }).click({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: "Play the coffee bean animation" })).toBeVisible();
});
