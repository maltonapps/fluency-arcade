import { defineConfig, devices } from "@playwright/test";

import { serverEnv } from "./e2e/fixtures/serverEnv";

const TODAY_URL = "http://localhost:3393";

/** The built website, which visitors reach through the server below. */
const BUILD_PORT = 3394;

/** `SITE_URL` and `API_URL` in the website's `test` settings (`apps/site/wrangler.jsonc`). */
const PORT = 3395;
const WEBSITE_URL = `http://localhost:${PORT}`;

/**
 * The browser tests of the new website's signed-in pages (`apps/site`, ADR
 * 0044), here as they need the test database (ADR 0021). They read the built
 * website in Cloudflare's runtime and the API of a production build of
 * today's site, both at the website's address as they will be live, through
 * a server that can make one read fail. Its public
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
      // The browser signs in at the website's address.
      env: serverEnv(WEBSITE_URL),
    },
    {
      command: `pnpm website-front:serve ${PORT} ${TODAY_URL} http://localhost:${BUILD_PORT}`,
      port: PORT,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `pnpm --filter @fluency-arcade/site build && pnpm --filter @fluency-arcade/site preview --host localhost --port ${BUILD_PORT} --strictPort`,
      url: `http://localhost:${BUILD_PORT}/robots.txt`,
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
