import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { expect, test } from "@playwright/test";
import sharp from "sharp";

import { checkAccessibility, collectErrors, openAdmin } from "./staff-helpers";

/* One person per device works through the admin in order, the way staff would. */
test.describe.configure({ mode: "default" });

async function subjectsTo(recipient: string) {
  const folder = path.resolve("test-results", "e2e-data", "emails");
  const files = (await readdir(folder)).filter((file) => file.endsWith(".json"));
  const texts = await Promise.all(files.map((file) => readFile(path.join(folder, file), "utf8")));
  return texts.flatMap((text) => (text.endsWith("}") && (JSON.parse(text) as { to: string }).to === recipient ? [(JSON.parse(text) as { subject: string }).subject] : []));
}

test("a course is written, illustrated, published and taken down again", async ({ page }, { project }) => {
  const errors = collectErrors(page);
  const title = `Milk ${project.name}`;
  await openAdmin(page, project.name, "/admin/courses/new");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByLabel("Title", { exact: true })).toHaveAttribute("aria-invalid", "true");

  await page.getByLabel("Title", { exact: true }).fill(title);
  await page.getByLabel("Short text").fill("A test of the course form.");
  const editor = page.getByRole("textbox", { name: "Full description" });
  await editor.click();
  await page.getByRole("button", { name: "Heading", exact: true }).click();
  await page.keyboard.type("Texture first");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Bold" }).click();
  await page.keyboard.type("Listen to the milk.");
  await page.getByRole("button", { name: "Add part" }).click();
  await page.getByRole("group", { name: "What the course covers" }).getByLabel("Title").fill("Day one");
  await page.getByLabel("Topics").fill("Steam\nPour");

  await page.getByRole("button", { name: "Choose an image for Main image" }).click();
  const picture = await sharp({ create: { width: 600, height: 400, channels: 3, background: "#845228" } }).png().toBuffer();
  const picker = page.getByRole("dialog", { name: "Choose an image" });
  await picker.getByLabel("Image files").setInputFiles({ name: "not-a-picture.png", mimeType: "image/png", buffer: Buffer.from("hello") });
  await expect(picker.getByRole("alert")).toContainText(/not-a-picture|image/i);
  await picker.getByLabel("Image files").setInputFiles({ name: `milk-${project.name}.png`, mimeType: "image/png", buffer: picture });
  await expect(picker).toBeHidden();
  await expect(page.getByRole("button", { name: "Replace for Main image" })).toBeVisible();

  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.waitForURL(/\/admin\/courses\/[0-9a-f-]{36}/);
  await expect(page.getByLabel("Web address")).toHaveValue(`milk-${project.name}`);
  const address = `/courses/milk-${project.name}`;
  expect((await page.request.get(address)).status()).toBe(404);

  await page.getByLabel("Status").selectOption("published");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved.", { exact: true })).toBeVisible();
  const visitor = await page.context().browser()!.newPage();
  await visitor.goto(new URL(address, page.url()).href);
  await expect(visitor.getByRole("heading", { name: "Texture first", level: 2 })).toBeAttached();
  await expect(visitor.locator("strong", { hasText: "Listen to the milk." })).toBeAttached();
  await expect(visitor.getByText("Pour", { exact: true })).toBeAttached();
  await expect(visitor.locator('meta[property="og:image"]')).toHaveAttribute("content", /local-storage/);
  await visitor.close();

  await page.getByRole("button", { name: "Move to trash" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Keep it as it is" }).click();
  await expect(page.getByRole("button", { name: "Move to trash" })).toBeFocused();
  await page.getByRole("button", { name: "Move to trash" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Move to trash" }).click();
  await page.waitForURL("**/admin/courses");
  await expect(page.getByRole("link", { name: title })).toHaveCount(0);
  await expect.poll(async () => (await page.request.get(address)).status()).toBe(404);
  await page.getByRole("link", { name: "Trash" }).click();
  await expect(page.getByRole("button", { name: `Restore ${title}` })).toBeVisible();
  expect(errors.filter((error) => !/status of (400|422)/.test(error))).toEqual([]);
});

test("an enquiry is found, answered, noted, exported and archived", async ({ page }, { project }) => {
  const subject = `Weekend dates, ${project.name}`;
  await page.goto("/contact");
  await page.getByLabel("Full name").fill("Ram Example");
  await page.getByLabel("Email").fill(`ram-${project.name}@example.com`);
  await page.getByLabel("Subject").fill(subject);
  await page.getByLabel("Message").fill("Is there a weekend course?");
  await page.getByLabel(/I have read/).check();
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByRole("heading", { name: "Thank you, we have your enquiry" })).toBeVisible();

  await openAdmin(page, project.name, "/admin");
  await page.getByRole("link", { name: /^Notifications, \d+ unread/ }).click();
  await page.waitForURL("**/admin/notifications");
  await openAdmin(page, project.name, `/admin/inquiries?q=ram-${project.name}`);
  await page.getByRole("link", { name: subject }).click();
  await expect(page.getByRole("heading", { level: 1, name: subject })).toBeVisible();
  await page.getByLabel("Status").selectOption("answered");
  await expect(page.getByText("Changed the status: New to Answered")).toBeVisible();
  await page.getByRole("button", { name: "Add note" }).click();
  await expect(page.getByText("Write a note first.")).toBeVisible();
  await page.getByLabel("New note").fill("Called back.");
  await page.getByRole("button", { name: "Add note" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Called back." })).toBeVisible();
  await expect(page.getByLabel("New note")).toHaveValue("");
  await checkAccessibility(page);

  await page.goto(`/admin/inquiries?q=ram-${project.name}`);
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Export to CSV" }).click()]);
  expect(await readFile(await download.path(), "utf8")).toContain(`Answered,Ram Example,ram-${project.name}@example.com`);

  await page.getByRole("link", { name: subject }).click();
  await page.getByRole("button", { name: /^Archive/ }).click();
  await expect(page.getByText("Archived", { exact: true })).toBeVisible();
  await page.goto(`/admin/inquiries?q=ram-${project.name}`);
  await expect(page.getByText("No enquiry matches these filters.")).toBeVisible();
});

test("an appointment is approved, moved and shown on the calendar", async ({ page }, { project }) => {
  const address = `sita-${project.name}@example.com`;
  await page.goto("/book");
  await page.getByRole("radio", { name: /^Visit the school/ }).check({ force: true });
  await page.getByRole("group", { name: "Choose a day" }).getByRole("button").nth(project.name === "desktop" ? 5 : 7).click();
  await page.getByRole("group", { name: "Choose a time" }).getByRole("radio").nth(1).check({ force: true });
  await page.getByLabel("Full name").fill(`Sita ${project.name}`);
  await page.getByLabel("Email").fill(address);
  await page.getByLabel(/I have read/).check();
  await page.getByRole("button", { name: "Request this time" }).click();
  await expect(page.getByRole("heading", { name: "We have your request" })).toBeVisible();

  await openAdmin(page, project.name, `/admin/appointments?q=sita-${project.name}`);
  await page.getByRole("row", { name: new RegExp(`Sita ${project.name}`) }).getByRole("link").click();
  await page.getByRole("button", { name: "Approve" }).click();
  await page.getByLabel("Message to the visitor").fill("Please use the side door.");
  await page.getByRole("button", { name: "Approve and send email" }).click();
  await expect(page.getByText("The visitor is being told by email.")).toBeVisible();
  await expect.poll(async () => (await subjectsTo(address)).length).toBe(2);

  await page.getByRole("button", { name: "Change the time" }).click();
  await page.getByRole("button", { name: "Change the time and send email" }).click();
  await expect(page.getByText("Choose a day and time.")).toBeVisible();
  // Far from the times other tests book, and different for each device.
  const times = page.getByLabel("New time").getByRole("option");
  await page.getByLabel("New time").selectOption({ index: (await times.count()) - (project.name === "desktop" ? 3 : 6) });
  await page.getByRole("button", { name: "Change the time and send email" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByText("Moved an appointment")).toBeVisible();
  await expect.poll(async () => (await subjectsTo(address)).length).toBe(3);
  await checkAccessibility(page);

  // It is now within a few days, which may already be next month.
  await page.goto("/admin/appointments?view=calendar");
  const entry = page.getByRole("link", { name: new RegExp(`Sita ${project.name}`) }).filter({ visible: true });
  if ((await entry.count()) === 0) await page.getByRole("link", { name: "Next month" }).click();
  await expect(entry.first()).toBeVisible();
  await checkAccessibility(page);
});

test("texts and settings reach the website", async ({ page }, { project }) => {
  if (project.name === "desktop") {
    await openAdmin(page, project.name, "/admin/settings/footer");
    await page.getByLabel(/^Text under the logo/).fill("Written in the settings.");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("Saved. The website uses it now.")).toBeVisible();
    await page.goto("/privacy");
    await expect(page.getByRole("contentinfo").getByText("Written in the settings.")).toBeVisible();
    return;
  }
  await openAdmin(page, project.name, "/admin/pages/about");
  await page.getByRole("heading", { name: "Facilities" }).click();
  const section = page.locator("details[open]");
  await section.getByLabel("Heading").fill("Two machines, side by side");
  await section.getByLabel(/^Text/).fill("Sample text for a test.");
  await section.getByRole("button", { name: "Save", exact: true }).click();
  await expect(section.getByText("Saved. The website is up to date.")).toBeVisible();
  await page.goto("/about");
  await expect(page.getByRole("heading", { name: "Two machines, side by side" })).toBeAttached();
});

test("staff are invited, given a role and shut out again", async ({ page }, { project }) => {
  const name = `Friend ${project.name}`;
  await openAdmin(page, project.name, "/admin/users");
  await page.getByRole("button", { name: "Invite someone" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Send invitation" }).click();
  await expect(page.getByText("Enter a name.")).toBeVisible();
  await dialog.getByLabel("Name").fill(name);
  await dialog.getByLabel("Email").fill(`friend-${project.name}@example.com`);
  await dialog.getByLabel("Role").selectOption("editor");
  await checkAccessibility(page);
  await dialog.getByRole("button", { name: "Send invitation" }).click();
  await expect(page.getByText(/The invitation is on its way/)).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  await page.getByLabel(`Role of ${name}`).selectOption("admin");
  await page.getByRole("button", { name: "Change role" }).click();
  await expect(page.getByLabel(`Role of ${name}`)).toHaveValue("admin");
  await page.getByRole("button", { name: `Disable ${name}` }).click();
  await page.getByRole("button", { name: "Disable account" }).click();
  await expect(page.getByRole("button", { name: `Enable ${name}` })).toBeVisible();
  await page.goto("/admin/activity?area=staff");
  await expect(page.getByText("Changed a staff member’s role: Editor to Admin").first()).toBeVisible();
});
