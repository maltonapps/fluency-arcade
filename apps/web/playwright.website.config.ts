import { defineConfig, devices } from "@playwright/test";

import { serverEnv } from "./e2e/fixtures/serverEnv";

const TODAY_URL = "http://localhost:3393";

/** `API_URL` in the website's `test` settings (`apps/site/wrangler.jsonc`). */
const API_PORT = 3394;

const PORT = 3395;
const WEBSITE_URL = `http://localhost:${PORT}`;

/**
 * The browser tests of the new website's signed-in pages (`apps/site`, ADR
 * 0044), here as they need the test database (ADR 0021). They read the built
 * website in Cloudflare's runtime, which reads the API of a production build
 * of today's site, through a server that can make one read fail. Its public
 * pages' tests are in `apps/site/e2e`.
 */
export default defineConfig({
  testDir: "e2e/website",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: WEBSITE_URL,
    trace: "retain-on-failure",
    viewport: { width: 1280, height: 800 },
  },
  webServer: [
    {
      command: `pnpm build && pnpm start --port ${new URL(TODAY_URL).port}`,
      url: TODAY_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
      env: serverEnv(TODAY_URL),
    },
    {
      command: `pnpm failing-api:serve ${API_PORT} ${TODAY_URL}`,
      port: API_PORT,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `pnpm --filter @fluency-arcade/site build && pnpm --filter @fluency-arcade/site preview --host localhost --port ${PORT} --strictPort`,
      url: `${WEBSITE_URL}/robots.txt`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        CLOUDFLARE_ENV: "test",
        OPERATOR_NAME: "E2E Operator",
        OPERATOR_EMAIL: "operator@e2e.invalid",
      },
    },
  ],
});
