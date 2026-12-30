import { defineConfig, devices } from "@playwright/test";

const port = 3105;

/** `pnpm test:e2e` builds the site with sample content and tests that build. */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 4,
  // The longest tests take about 20 seconds. The rest is room for a busy computer.
  timeout: 60_000,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  // Uses the installed Google Chrome, so no separate browser download is needed.
  use: { baseURL: `http://localhost:${port}`, channel: "chrome" },
  projects: [
    { name: "sign-in", testMatch: "*.setup.ts" },
    { name: "desktop", dependencies: ["sign-in"], use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", dependencies: ["sign-in"], use: { ...devices["Pixel 7"] } },
  ],
  // Prepares a separate database, builds the site from it and serves it.
  webServer: { command: `tsx --conditions=react-server tests/support/e2e-server.ts ${port}`, port, reuseExistingServer: false, timeout: 180_000 },
});
