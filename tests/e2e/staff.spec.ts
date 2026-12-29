import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import sharp from "sharp";

const password = "seven quiet kettles";
const emails = path.resolve("test-results", "e2e-data", "emails");

async function inviteLink(address: string) {
  for (const file of await readdir(emails)) {
    if (!file.endsWith(".json")) continue;
    const email = JSON.parse(await readFile(path.join(emails, file), "utf8")) as { to: string; text: string };
    if (email.to === address) return email.text.match(/http\S+reset-password\S+/)![0];
  }
  throw new Error(`No invitation for ${address}`);
}

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    // Failed sign-ins and missing pages are expected here.
    if (message.type() === "error" && !/status of (401|404)/.test(message.text())) errors.push(message.text());
  });
  return errors;
}

async function signIn(page: Page, address: string, secret = password) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(address);
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "Sign in" }).click();
}

async function checkAccessibility(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => `${page.url()} ${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
}

test("an owner accepts the invitation, signs in, uploads an image and signs out", async ({ page }, { project }) => {
  const errors = collectErrors(page);
  const address = `owner-${project.name}@example.com`;
  await page.goto(await inviteLink(address));
  await expect(page.getByRole("heading", { name: "Set your password" })).toBeVisible();
  await checkAccessibility(page);
  await page.getByLabel("New password").fill(password);
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(page.getByLabel("New password")).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByText("Your password is saved.")).toBeVisible();

  await signIn(page, address, "the wrong password");
  await expect(page.getByRole("alert").filter({ hasText: "do not match" })).toBeVisible();
  await checkAccessibility(page);
  await signIn(page, address);
  await expect(page.getByRole("heading", { name: `Welcome, Owner ${project.name}` })).toBeVisible();
  await expect(page.getByText("Connected services")).toBeVisible();
  await expect(page.getByText("Failed sign-in attempt").first()).toBeVisible();
  await checkAccessibility(page);

  const picture = await sharp({ create: { width: 40, height: 20, channels: 3, background: "#845228" } }).png().toBuffer();
  const uploaded = await page.evaluate(async (bytes) => {
    const file = new Blob([new Uint8Array(bytes)], { type: "image/png" });
    const json = { "Content-Type": "application/json" };
    const start = await fetch("/api/admin/media", { method: "POST", headers: json, body: JSON.stringify({ fileName: "cup.png", contentType: file.type, sizeBytes: file.size }) });
    const { id, upload } = (await start.json()) as { id: string; upload: { url: string; headers: Record<string, string> } };
    const sent = await fetch(upload.url, { method: "PUT", headers: upload.headers, body: file });
    const wrongSize = await fetch(upload.url, { method: "PUT", headers: upload.headers, body: "something else" });
    const finish = await fetch(`/api/admin/media/${id}`, { method: "POST" });
    return { sent: sent.status, wrongSize: wrongSize.status, image: (await finish.json()) as { url: string; width: number } };
  }, [...picture]);
  expect(uploaded).toMatchObject({ sent: 200, image: { width: 40 } });
  const image = await page.request.get(uploaded.image.url);
  expect(image.headers()["content-type"]).toBe("image/webp");

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/login");
  await page.goto("/admin");
  await expect(page).toHaveURL("/login");
  // The 403 is the browser reporting the refused upload above.
  expect(errors.filter((error) => !error.includes("403"))).toEqual([]);
  expect(uploaded.wrongSize).toBe(403);
});

test("an editor sees no system information", async ({ page }, { project }) => {
  const address = `editor-${project.name}@example.com`;
  await page.goto(await inviteLink(address));
  await page.getByLabel("New password").fill(password);
  await page.getByRole("button", { name: "Save password" }).click();
  await page.waitForURL("**/login?reset=1");
  await signIn(page, address);
  await expect(page.getByRole("heading", { name: /^Welcome/ })).toBeVisible();
  await expect(page.getByText("Connected services")).toHaveCount(0);
  await expect(page.getByText("Recent activity")).toHaveCount(0);
  await page.goto("/admin/unknown");
  await expect(page.getByRole("heading", { name: "This page isn’t here" })).toBeVisible();
});

test("visitors cannot reach the admin or its API", async ({ page, request, baseURL }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL("/login");
  // A made-up cookie gets past the early redirect, but not past the real check.
  await page.context().addCookies([{ name: "coffee-corner.session_token", value: "made-up", url: baseURL! }]);
  await page.goto("/admin");
  await expect(page).toHaveURL("/login");

  const data = { fileName: "a.png", contentType: "image/png", sizeBytes: 10 };
  expect((await request.post("/api/admin/media", { data, headers: { Origin: baseURL! } })).status()).toBe(401);
  expect((await request.post("/api/admin/media", { data, headers: { Origin: "https://attacker.example" } })).status()).toBe(403);
  expect((await request.get("/api/local-storage/pending/00000000-0000-0000-0000-000000000000")).status()).toBe(404);
});

test("asking for a reset link works and says nothing about the account", async ({ page }) => {
  await page.goto("/forgot-password");
  await checkAccessibility(page);
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByRole("button", { name: "Send the link" }).click();
  await expect(page.getByText("If that address has a staff account")).toBeVisible();
});

test("pages carry security headers, and staff pages the strict script policy", async ({ request }) => {
  const [home, login] = await Promise.all([request.get("/"), request.get("/login")]);
  for (const response of [home, login]) {
    expect(response.headers()).toMatchObject({ "x-content-type-options": "nosniff", "x-frame-options": "DENY" });
    expect(response.headers()["x-powered-by"]).toBeUndefined();
    expect(response.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  }
  const scripts = login.headers()["content-security-policy"]!.split("; ").find((directive) => directive.startsWith("script-src"));
  expect(scripts).toMatch(/'nonce-[^']+' 'strict-dynamic'$/);
  expect(login.headers()["cache-control"]).toContain("no-store");
});
