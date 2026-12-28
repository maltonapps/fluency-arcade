import { defineConfig, devices } from "@playwright/test";

const url = "http://127.0.0.1:4173";

/**
 * The website's browser tests, on CI only: they read the built pages from
 * Cloudflare's own runtime, with JavaScript off, as the pages need none. No
 * retries: a flaky test is fixed or removed (ADR 0021).
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: url,
    javaScriptEnabled: false,
    trace: "retain-on-failure",
    viewport: { width: 1280, height: 800 },
  },
  webServer: {
    command: "pnpm build && pnpm preview --host 127.0.0.1 --port 4173",
    url: `${url}/robots.txt`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      OPERATOR_NAME: "E2E Operator",
      OPERATOR_EMAIL: "operator@e2e.invalid",
    },
  },
});
