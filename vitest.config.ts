import path from "node:path";

import { defineConfig } from "vitest/config";

/** Server tests against a real PostgreSQL. Each test file gets its own copy of the database, so files run in parallel. */
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve("src"),
      // The real package throws unless Next.js is bundling for the server.
      "server-only": path.resolve("tests/support/empty.ts"),
    },
  },
  test: {
    include: ["tests/integration/**/*.test.ts"],
    globalSetup: "tests/support/template-database.ts",
    setupFiles: "tests/support/database.ts",
    maxWorkers: 4,
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
});
