import { defineConfig, devices } from "@playwright/test";

const port = 3105;

/** Runs against the production build: `pnpm build && pnpm test:e2e`. */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 4,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  // Uses the installed Google Chrome, so no separate browser download is needed.
  use: { baseURL: `http://localhost:${port}`, channel: "chrome" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  // Prepares a separate database, then serves the production build.
  webServer: { command: `tsx --conditions=react-server tests/support/e2e-server.ts ${port}`, port, reuseExistingServer: false },
});
