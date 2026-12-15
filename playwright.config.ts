import { fileURLToPath } from "node:url";
import { defineConfig, devices } from "@playwright/test";
import { config } from "dotenv";

// Test fixtures (src/core/test/staff.ts) need DATABASE_URL: read .env.local like Next and Prisma. CI sets it directly.
config({ path: fileURLToPath(new URL("./.env.local", import.meta.url)), quiet: true });

// End-to-end tests. Names include requirement IDs so `npm run test:e2e -- --grep "FR-XXX-NNN"` works.
// Playwright starts the app itself: the production build in CI (`npm run build` runs first), the dev server locally.
// Customer pages are at /, the admin at /admin (CR-013).
const isCI = !!process.env.CI;
const BASE_URL = "http://localhost:3000";
const phone = { ...devices["Desktop Chrome"], viewport: { width: 360, height: 780 }, hasTouch: true };
const laptop = { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } };

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // CI runners have 2 CPUs; fullyParallel does nothing with the old default of 1 worker.
  // If this causes new flakiness (admin-settings-stock changes a global setting and
  // shop tests share catalogue data), serialize the affected spec with
  // test.describe.configure({ mode: "serial" }) rather than reverting this to 1.
  workers: isCI ? 2 : undefined,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["dot"], ["html", { open: "never" }]] : [["line"]],
  use: { baseURL: BASE_URL, trace: "retain-on-failure" },
  // DES-006: the customer site at the smallest phone width and a laptop width.
  // FR-ADM-011: the admin is desktop-first but must work at 360 px, so it runs in both too.
  projects: [
    { name: "phone-360", use: phone },
    { name: "laptop-1440", use: laptop },
  ],
  webServer: {
    command: `npm run ${isCI ? "start" : "dev"}`,
    url: BASE_URL,
    // NFR-STOR-001: tests store photos on local disk, even when .env.local has Cloudinary credentials.
    // A dev server that is already running keeps its own settings.
    env: { CLOUDINARY_URL: "" },
    reuseExistingServer: !isCI,
    timeout: 120_000,
  },
});
