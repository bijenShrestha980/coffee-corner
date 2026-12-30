import { expect, test } from "@playwright/test";

import { adminPages, inviteLink, latestEmail, password, signIn } from "./staff-helpers";

/** What an Editor may open, from the table in docs/PLAN.md. */
const editorPages = /^(|blog.*|news.*|gallery.*|media|notifications|account)$/;

test("no admin page opens for a made-up session", async ({ page, baseURL }) => {
  await page.context().addCookies([{ name: "coffee-corner.session_token", value: "made-up.signature", url: baseURL! }]);
  expect((await page.request.get("/admin/inquiries/export")).status()).toBe(401);
  for (const address of [...adminPages.flat(), "unknown"]) {
    // The second way is how the site itself loads a page after a click.
    for (const headers of [{}, { RSC: "1" }] as Record<string, string>[]) {
      const response = await page.request.get(`/admin/${address}`, { headers });
      const text = await response.text();
      expect(`${response.url()} ${text}`, address).toContain("/login");
      expect(text, address).not.toMatch(/Daily work|Sample course|@example\.com/);
    }
  }
});

test("a colleague resets a forgotten password, and an Editor's pages end where the role ends", async ({ page, browser }, { project }) => {
  const address = `writer-${project.name}@example.com`;
  await page.goto(await inviteLink(address));
  await page.getByLabel("New password").fill(password);
  await page.getByRole("button", { name: "Save password" }).click();
  await page.waitForURL("**/login?reset=1");
  await signIn(page, address);
  await page.waitForURL("**/admin");

  for (const wanted of adminPages.flat()) {
    const response = await page.request.get(`/admin/${wanted}`);
    expect(`${wanted} ${response.status()}`).toBe(`${wanted} ${editorPages.test(wanted.split("?")[0]!) ? 200 : 404}`);
  }

  const other = await browser.newPage();
  await other.goto(new URL("/login", page.url()).href);
  await other.getByRole("link", { name: /forgot/i }).click();
  await expect(other.getByRole("heading", { name: "Forgot password" })).toBeVisible();
  await other.getByLabel("Email").fill(address);
  await other.getByRole("button", { name: "Send the link" }).click();
  await expect(other.getByText("If that address has a staff account")).toBeVisible();
  const findLink = async () => (await latestEmail(address, /reset/i))?.text.match(/http\S+reset-password\S+/)?.[0] ?? "";
  await expect.poll(findLink).toContain("token=");
  const link = await findLink();
  await other.goto(link);
  await other.getByLabel("New password").fill("Password12345");
  await other.getByRole("button", { name: "Save password" }).click();
  await expect(other.getByText("This password is easy to guess.")).toBeVisible();
  await other.getByLabel("New password").fill("four slow lanterns");
  await other.getByRole("button", { name: "Save password" }).click();
  await other.waitForURL("**/login?reset=1");

  // The new password ended the first session, works itself, and the link is spent.
  await page.goto("/admin");
  await expect(page).toHaveURL("/login");
  await signIn(page, address);
  await expect(page.getByRole("alert").filter({ hasText: "do not match" })).toBeVisible();
  await signIn(page, address, "four slow lanterns");
  await page.waitForURL("**/admin");
  await other.goto(link);
  await other.getByLabel("New password").fill("five slow lanterns");
  await other.getByRole("button", { name: "Save password" }).click();
  await expect(other.getByText("This link has expired or was already used.")).toBeVisible();
  await other.close();
});

test("pages and errors give nothing away about the system", async ({ request }) => {
  for (const address of ["/", "/login", "/nothing-here", "/api/nothing-here", "/api/admin/media", "/api/auth/get-session", "/.env", "/.env.local", "/.git/config", "/package.json", "/%2e%2e/.env"]) {
    const response = await request.get(address);
    const headers = response.headers();
    expect(headers["x-powered-by"], address).toBeUndefined();
    expect(headers["x-content-type-options"], address).toBe("nosniff");
    expect(headers["access-control-allow-origin"], address).toBeUndefined();
    expect(await response.text(), address).not.toMatch(/DATABASE_URL|BETTER_AUTH_SECRET|node_modules|postgres/i);
  }
});

test("the admin can be added to a phone's Home Screen, which iPhones need for notifications", async ({ page, request }) => {
  await page.goto("/login");
  const address = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifest = await request.get(address!);
  expect(manifest.headers()["content-type"]).toContain("application/manifest+json");
  const { display, start_url, icons } = (await manifest.json()) as { display: string; start_url: string; icons: { src: string }[] };
  expect({ display, start_url }).toEqual({ display: "standalone", start_url: "/admin" });
  for (const path of [...icons.map(({ src }) => src), (await page.locator('link[rel="apple-touch-icon"]').getAttribute("href"))!]) {
    expect((await request.get(path)).headers()["content-type"], path).toBe("image/png");
  }
  // Visitors are not offered an app.
  await page.goto("/");
  await expect(page.locator('link[rel="manifest"]')).toHaveCount(0);
});
