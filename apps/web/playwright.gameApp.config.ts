import { defineConfig, devices } from "@playwright/test";

import { serverEnv } from "./e2e/fixtures/serverEnv";

const API_URL = "http://localhost:3387";
const PORT = 3389;
const GAME_APP_URL = `http://localhost:${PORT}`;

const viewport = { width: 1280, height: 800 };

/**
 * The browser tests of the game app (`apps/mobile` in a browser, ADR 0045),
 * on a desktop in Chromium and in WebKit, whose input methods differ. They
 * play the release build, whose `/api` goes on to a production build of the
 * website on the test database (ADR 0021).
 */
export default defineConfig({
  testDir: "e2e/game-app",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: GAME_APP_URL, trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], viewport } },
    { name: "webkit", use: { ...devices["Desktop Safari"], viewport } },
  ],
  webServer: [
    {
      command: `pnpm build && pnpm start --port ${new URL(API_URL).port}`,
      url: API_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
      env: {
        ...serverEnv(API_URL),
        BETTER_AUTH_TRUSTED_ORIGINS: GAME_APP_URL,
      },
    },
    {
      command: `pnpm --filter @fluency-arcade/mobile build:web && pnpm game-app:serve ${PORT} ${API_URL}`,
      url: GAME_APP_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
      // Set here, so the release build's own settings never reach the live site or Sentry.
      env: {
        EXPO_PUBLIC_API_URL: API_URL,
        EXPO_PUBLIC_SITE_URL: API_URL,
        EXPO_PUBLIC_SENTRY_DSN: "",
      },
    },
  ],
});
