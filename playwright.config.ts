import { defineConfig, devices } from "@playwright/test";

const port = 3105;

/** The installed Google Chrome, so no separate browser download is needed. */
const chrome = { channel: "chrome" };

/**
 * Firefox and Safari's engine need a download first: npx playwright install firefox webkit
 * Run them one at a time, for example: --project=safari. They would compete for the same appointment times.
 */
const otherBrowsers = process.env.E2E_OTHER_BROWSERS
  ? [
      { name: "firefox", dependencies: ["sign-in"], use: { ...devices["Desktop Firefox"] } },
      { name: "safari", dependencies: ["sign-in"], use: { ...devices["Desktop Safari"] } },
      { name: "iphone", dependencies: ["sign-in"], use: { ...devices["iPhone 15"] } },
    ]
  : [];

/** `pnpm test:e2e` builds the site with sample content and tests that build. */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 4,
  // The longest tests take about 20 seconds. The rest is room for a busy computer.
  timeout: 60_000,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { baseURL: `http://localhost:${port}` },
  projects: [
    { name: "sign-in", testMatch: "*.setup.ts", use: chrome },
    { name: "desktop", dependencies: ["sign-in"], use: { ...devices["Desktop Chrome"], ...chrome, viewport: { width: 1440, height: 900 } } },
    { name: "mobile", dependencies: ["sign-in"], use: { ...devices["Pixel 7"], ...chrome } },
    ...otherBrowsers,
  ],
  // Prepares a separate database, builds the site from it and serves it.
  webServer: { command: `tsx --conditions=react-server tests/support/e2e-server.ts ${port}`, port, reuseExistingServer: false, timeout: 180_000 },
});
