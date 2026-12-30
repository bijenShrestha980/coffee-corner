import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, type Route, test } from "@playwright/test";

const pages = [
  "/",
  "/about",
  "/courses",
  "/courses/barista-training-program",
  "/courses/sample-complete-course",
  "/gallery",
  "/news",
  "/news/sample-news",
  "/blog",
  "/blog/sample-featured-article",
  "/contact",
  "/book",
  "/privacy",
  "/terms",
];

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(`${page.url()} ${message.text()}`));
  return errors;
}

async function emailsTo(recipient: string) {
  const folder = path.resolve("test-results", "e2e-data", "emails");
  const files = (await readdir(folder)).filter((file) => file.endsWith(".json"));
  const emails = await Promise.all(
    files.map(async (file) => {
      const content = await readFile(path.join(folder, file), "utf8");
      // Another test's email may be half written. The caller polls, so it is read again.
      return content.endsWith("}") ? (JSON.parse(content) as { to: string; subject: string }) : null;
    }),
  );
  return emails.flatMap((email) => (email?.to === recipient ? [email.subject] : []));
}

for (const [name, group] of [["first", pages.slice(1, 7)], ["second", pages.slice(7)]] as const) {
  test(`every page is accessible, error-free and fits the screen, ${name} half`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const errors = collectErrors(page);
    const problems: string[] = [];
    for (const address of group) {
      const response = await page.goto(address);
      expect(response?.status(), address).toBe(200);
      await expect(page.getByRole("heading", { level: 1 }), address).toHaveCount(1);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      problems.push(...violations.map((v) => `${address} ${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`));
      const size = page.viewportSize()!;
      for (const width of [320, 820, 1024, 1280, size.width]) {
        await page.setViewportSize({ width, height: size.height });
        const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (extra > 0) problems.push(`${address} is ${extra}px too wide at ${width}px`);
      }
    }
    expect(problems).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("every link inside the site leads somewhere", async ({ request }) => {
  const links = new Set<string>();
  for (const address of pages) {
    const html = await (await request.get(address)).text();
    for (const [, href] of html.matchAll(/<a[^>]+href="(\/[^"#?]*)/g)) links.add(href!);
  }
  // Ten fixed pages, three courses, three articles and two news items.
  expect(links.size).toBeGreaterThanOrEqual(18);
  const broken = [];
  // The admin tests publish and remove these while this runs.
  for (const link of links) if (!link.startsWith("/courses/milk-") && (await request.get(link)).status() !== 200) broken.push(link);
  expect(broken).toEqual([]);
});

test("drafts and scheduled articles stay hidden", async ({ request }) => {
  for (const address of ["/courses/sample-draft-course", "/blog/sample-draft-article", "/blog/sample-scheduled-article"]) expect((await request.get(address)).status(), address).toBe(404);
  const everything = (await Promise.all(["/", "/courses", "/blog", "/sitemap.xml", "/contact"].map(async (address) => (await request.get(address)).text()))).join();
  expect(everything).not.toMatch(/sample-draft|sample-scheduled|Sample draft/);
});

test("search engines get a sitemap, rules, addresses and descriptions", async ({ page, request, baseURL }) => {
  expect(await (await request.get("/sitemap.xml")).text()).toContain(`${baseURL}/courses/barista-training-program`);
  expect(await (await request.get("/robots.txt")).text()).toMatch(/Disallow: \/admin[\s\S]*Sitemap:/);
  await page.goto("/courses/sample-complete-course");
  await expect(page).toHaveTitle("Sample course with every detail | Coffee Corner");
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", `${baseURL}/courses/sample-complete-course`);
  await expect(page.locator("meta[property='og:image']").first()).toHaveAttribute("content", /^http/);
  const data = JSON.parse((await page.locator("script[type='application/ld+json']").first().textContent())!) as { "@type": string };
  expect(data["@type"]).toBe("Course");
});

test("a visitor asks about a course", async ({ page }, { project }) => {
  const address = `maya-${project.name}@example.com`;
  await page.goto("/courses/barista-training-program");
  await page.getByRole("link", { name: "Ask about this course" }).first().click();
  await expect(page).toHaveURL(/\/contact\?course=barista-training-program/);
  await expect(page.getByLabel("Course")).toHaveValue(/.{36}/);
  await expect(page.getByLabel("Subject")).toHaveValue("Question about Barista Training Program");

  await page.getByLabel("Full name").fill("Maya Example");
  await page.getByLabel("Email").fill(address);
  await page.getByLabel("Phone").fill("please call");
  await page.getByLabel("Message").fill("When does the next course start?");
  await page.getByLabel(/I have read/).check();
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByText("Please check the highlighted fields.")).toBeFocused();
  await expect(page.getByText("Enter a phone number using digits.")).toBeVisible();
  await expect(page.getByLabel("Message")).toHaveValue("When does the next course start?");
  await expect(page.getByLabel("Course")).toHaveValue(/.{36}/);

  await page.getByLabel("Phone").fill("");
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByRole("heading", { name: "Thank you, we have your enquiry" })).toBeVisible();
  await expect.poll(() => emailsTo(address)).toEqual(["We have your enquiry"]);
});

test("shared links carry a title, a text and a picture", async ({ request }) => {
  for (const [address, title] of [["/", /Coffee Corner \| Barista school in Kathmandu/], ["/news", /News/], ["/courses/barista-training-program", /Barista Training Program/]] as const) {
    const html = await (await request.get(address)).text();
    const tag = (name: string) => html.match(new RegExp(`<meta property="og:${name}" content="([^"]+)"`))?.[1];
    expect(tag("title"), address).toMatch(title);
    expect(tag("description"), address).toBeTruthy();
    expect(tag("site_name"), address).toBe("Coffee Corner");
    expect((await request.get(new URL(tag("image")!).pathname)).headers()["content-type"], address).toMatch(/^image\//);
  }
});

test("text typed before the scripts have loaded is kept", async ({ page }) => {
  await page.route(/\.js(\?|$)/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await page.goto("/contact?course=barista-training-program", { waitUntil: "commit" });
  await page.getByLabel("Full name").fill("Early Example");
  await page.getByLabel("Subject").fill("My own subject");
  await expect(page.getByLabel("Course")).toHaveValue(/.{36}/, { timeout: 15_000 }); // the scripts have run
  await expect(page.getByLabel("Full name")).toHaveValue("Early Example");
  await expect(page.getByLabel("Subject")).toHaveValue("My own subject");
});

test("a visitor requests an appointment, and the time is then taken", async ({ page }, { project }) => {
  const address = `visitor-${project.name}@example.com`;
  await page.goto("/book");
  await page.getByRole("radio", { name: /^Visit the school/ }).check({ force: true });
  const day = page.getByRole("group", { name: "Choose a day" }).getByRole("button").nth(project.name === "desktop" ? 1 : 3);
  await day.click();
  const times = page.getByRole("group", { name: "Choose a time" }).getByRole("radio");
  const before = await times.count();
  await times.nth(2).check({ force: true });
  await page.getByLabel("Full name").fill("Visitor Example");
  await page.getByLabel("Email").fill(address);
  await page.getByLabel(/I have read/).check();
  await page.getByRole("button", { name: "Request this time" }).click();
  await expect(page.getByRole("heading", { name: "We have your request" })).toBeVisible();
  await expect.poll(() => emailsTo(address)).toEqual(["We have your appointment request"]);

  await page.goto("/book");
  await page.getByRole("radio", { name: /^Visit the school/ }).check({ force: true });
  await day.click();
  await expect(times).toHaveCount(before - 1);
});

test("the gallery filters and opens photos with the keyboard", async ({ page }) => {
  await page.goto("/gallery");
  const photos = page.getByRole("main").getByRole("listitem");
  await expect(photos).toHaveCount(12);
  await page.getByRole("button", { name: "Sample coffee" }).click();
  await expect(photos).toHaveCount(4);
  await expect(page).toHaveURL(/show=sample-coffee/);
  await photos.first().getByRole("button").click();
  const viewer = page.getByRole("dialog", { name: "Photo viewer" });
  await expect(viewer.getByText("1 of 4")).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(viewer.getByText("4 of 4")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect(photos.first().getByRole("button")).toBeFocused();
});

test("articles can be narrowed by category and by a tag link", async ({ page }) => {
  await page.goto("/blog");
  const cards = page.getByRole("region", { name: "More articles" }).getByRole("article");
  await expect(cards).toHaveCount(2);
  await page.getByRole("button", { name: "Sample technique" }).click();
  await expect(cards).toHaveCount(2);
  await page.goto("/blog/sample-article-three");
  await page.getByRole("list", { name: "Topics" }).getByRole("link", { name: "Sample espresso" }).click();
  await expect(page).toHaveURL(/show=tag-sample-espresso/);
  await expect(cards).toHaveCount(2);
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(cards).toHaveCount(2);
});

test("the map loads only when asked for", async ({ page }) => {
  await page.route("https://www.google.com/**", (route) => route.fulfill({ contentType: "text/html", body: "map" }));
  await page.goto("/contact");
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.getByRole("button", { name: "Show the map" }).click();
  await expect(page.locator("iframe")).toHaveAttribute("src", /google\.com\/maps/);
});

test("a lost connection keeps what the visitor typed, and it can be sent again", async ({ page }, { project }) => {
  // Its own visitor address, because one address may only send five forms in ten minutes.
  await page.setExtraHTTPHeaders({ "x-forwarded-for": project.name === "desktop" ? "192.0.2.1" : "192.0.2.2" });
  await page.goto("/contact");
  await page.getByLabel("Full name").fill("Ram Example");
  await page.getByLabel("Email").fill(`lost-${project.name}@example.com`);
  await page.getByLabel("Subject").fill("Weekend dates");
  await page.getByLabel("Message").fill("Do you teach at weekends?");
  await page.getByRole("checkbox").check();
  const offline = (route: Route) => (route.request().method() === "POST" ? route.abort("connectionreset") : route.fallback());
  await page.route("**/contact", offline);
  const send = page.locator("main form").getByRole("button");
  await send.click();
  await expect(page.getByText("The connection was lost")).toBeFocused();
  await expect(page.getByLabel("Message")).toHaveValue("Do you teach at weekends?");
  await expect(page.getByRole("checkbox")).toBeChecked();
  await page.unroute("**/contact", offline);
  await send.click();
  await expect(page.getByText("The connection was lost")).toHaveCount(0);
  await expect(page.locator("main form")).toHaveCount(0);
});
