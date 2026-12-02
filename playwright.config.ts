import { defineConfig, devices } from "@playwright/test";

// End-to-end tests for both apps. Names include requirement IDs so `npm run test:e2e -- --grep "FR-XXX-NNN"` works.
// Playwright starts both apps itself: production builds in CI (`npm run build` runs first), dev servers locally.
const isCI = !!process.env.CI;
const SHOP = "http://localhost:3000";
const ADMIN = "http://localhost:3001";

export default defineConfig({
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["dot"], ["html", { open: "never" }]] : [["line"]],
  use: { trace: "retain-on-failure" },
  projects: [
    // DES-006: customer site at the smallest phone width and a laptop width.
    {
      name: "shop-phone-360",
      testDir: "./apps/shop/e2e",
      use: {
        ...devices["Desktop Chrome"],
        baseURL: SHOP,
        viewport: { width: 360, height: 780 },
        hasTouch: true,
      },
    },
    {
      name: "shop-laptop-1440",
      testDir: "./apps/shop/e2e",
      use: { ...devices["Desktop Chrome"], baseURL: SHOP, viewport: { width: 1440, height: 900 } },
    },
    // FR-ADM-011: admin is desktop-first but must work at 360 px.
    {
      name: "admin-laptop-1440",
      testDir: "./apps/admin/e2e",
      use: { ...devices["Desktop Chrome"], baseURL: ADMIN, viewport: { width: 1440, height: 900 } },
    },
    {
      name: "admin-phone-360",
      testDir: "./apps/admin/e2e",
      use: {
        ...devices["Desktop Chrome"],
        baseURL: ADMIN,
        viewport: { width: 360, height: 780 },
        hasTouch: true,
      },
    },
  ],
  webServer: [
    {
      command: `npm run ${isCI ? "start" : "dev"} -w @ibrandz/shop`,
      url: SHOP,
      reuseExistingServer: !isCI,
      timeout: 120_000,
    },
    {
      command: `npm run ${isCI ? "start" : "dev"} -w @ibrandz/admin`,
      url: ADMIN,
      reuseExistingServer: !isCI,
      timeout: 120_000,
    },
  ],
});
