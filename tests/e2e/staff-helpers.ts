import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export const password = "seven quiet kettles";
const emails = path.resolve("test-results", "e2e-data", "emails");

/** Every page of the admin, in four groups that take about equally long. */
export const adminPages = [
  ["", "appointments?view=calendar", "courses?view=trash", "testimonials/statistics", "blog/new", "news/new", "pages/about", "users/roles", "settings/footer", "settings/notifications"],
  ["inquiries", "appointments/availability", "courses/categories", "gallery", "blog/categories", "news/categories", "pages/privacy", "settings/general", "settings/appointments", "activity"],
  ["inquiries?view=archived", "courses", "instructors", "gallery/categories", "blog/tags", "pages", "media", "settings/contact", "settings/seo", "notifications"],
  ["appointments", "courses/new", "testimonials", "blog", "news", "pages/home", "users", "settings/hours", "settings/email", "account"],
];

type Email = { to: string; subject: string; text: string };

export async function latestEmail(address: string, subject: RegExp): Promise<Email | undefined> {
  const files = (await readdir(emails)).filter((file) => file.endsWith(".json")).sort();
  const texts = await Promise.all(files.map((file) => readFile(path.join(emails, file), "utf8")));
  // Another test's email may be half written. Callers ask again.
  return texts.flatMap((text) => (text.endsWith("}") ? [JSON.parse(text) as Email] : [])).findLast((email) => email.to === address && subject.test(email.subject));
}

export async function inviteLink(address: string) {
  for (const file of await readdir(emails)) {
    if (!file.endsWith(".json")) continue;
    const email = JSON.parse(await readFile(path.join(emails, file), "utf8")) as { to: string; text: string };
    if (email.to === address) return email.text.match(/http\S+reset-password\S+/)![0];
  }
  throw new Error(`No invitation for ${address}`);
}

export function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    // Failed sign-ins and missing pages are expected here.
    if (message.type() === "error" && !/status of (401|404)/.test(message.text())) errors.push(message.text());
  });
  return errors;
}

export async function signIn(page: Page, address: string, secret = password) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(address);
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "Sign in" }).click();
}

export async function checkAccessibility(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => `${page.url()} ${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
}

/** Signed in once per device by staff.setup.ts. */
export const sessionFile = (device: string) => path.resolve("test-results", "e2e-data", `session-${device}.json`);

/** Opens an admin page as that person, also when the test began as a visitor. */
export async function openAdmin(page: Page, device: string, address: string) {
  const { cookies } = JSON.parse(await readFile(sessionFile(device), "utf8")) as { cookies: Parameters<ReturnType<Page["context"]>["addCookies"]>[0] };
  await page.context().addCookies(cookies);
  await page.goto(address);
}
