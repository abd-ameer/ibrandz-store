import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit and integration tests.
// Test names start with the requirement ID so they can be found and filtered.
// Concurrency tests for stock, holds and credit run against the real Postgres from docker compose (never mocks).
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // `server-only` throws outside React Server Components; tests import server code directly.
      "server-only": fileURLToPath(new URL("./src/core/test/server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
    setupFiles: ["./src/core/test/load-env.ts"],
  },
});
