import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit and integration tests for every workspace, run from the repo root.
// Test names start with the requirement ID so they can be found and filtered.
// Concurrency tests for stock, holds and credit run against the real Postgres from docker compose (never mocks).
export default defineConfig({
  resolve: {
    alias: {
      // `server-only` throws outside React Server Components; tests import server code directly.
      "server-only": fileURLToPath(new URL("./packages/core/test/server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    include: ["packages/*/src/**/*.test.ts", "packages/*/test/**/*.test.ts", "apps/*/src/**/*.test.ts"],
    environment: "node",
  },
});
