import { defineConfig, devices } from "@playwright/test";

import { LIVE_SITE_PORT, LIVE_SITE_URL } from "./e2e/fixtures/liveSite";
import { serverEnv } from "./e2e/fixtures/serverEnv";

const port = 3387;

/** The game app's and the new website's tests, which run on their own (`playwright.gameApp.config.ts`, `playwright.website.config.ts`). */
const OTHER_APPS = ["game-app/**", "website/**"];

/**
 * The browser tests (ADR 0021): they play the app the way a player does, on a
 * desktop in Chromium and on a phone in WebKit, since phone Safari is where
 * layout bugs have reached players. They run against a production build that
 * uses the throwaway test database `pnpm test:e2e` starts. No retries: a flaky
 * test is fixed or removed, never re-run until green.
 */
export default defineConfig({
  testDir: "e2e",
  testIgnore: OTHER_APPS,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  // A CI runner serving the build to two browsers at once can take several
  // seconds over a page or a server call; 5s (the default) fails real flows.
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
      },
      // Phone layout rules only.
      testIgnore: ["layout.spec.ts", ...OTHER_APPS],
    },
    {
      name: "phone",
      use: { ...devices["iPhone 13"], viewport: { width: 390, height: 844 } },
    },
  ],
  // Started one after the other, so the second serves the first one's build.
  webServer: [
    {
      command: `pnpm build && pnpm start --port ${port}`,
      url: `http://localhost:${port}`,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
      env: {
        ...serverEnv(`http://localhost:${port}`),
        // Sentry on, so SEND FEEDBACK shows, but sending to a closed port, so
        // nothing reaches Sentry; the feedback test stubs it. Not a port
        // browsers refuse (WebKit blocks 9 before page.route sees it).
        NEXT_PUBLIC_SENTRY_DSN: "https://public@127.0.0.1:59999/0",
      },
    },
    {
      command: `pnpm start --port ${LIVE_SITE_PORT}`,
      url: LIVE_SITE_URL,
      reuseExistingServer: !process.env.CI,
      env: {
        ...serverEnv(LIVE_SITE_URL),
        VERCEL_ENV: "production",
        // The live site's legal pages stop without them (`operatorFrom`).
        OPERATOR_NAME: "E2E Operator",
        OPERATOR_EMAIL: "operator@e2e.invalid",
      },
    },
  ],
});
