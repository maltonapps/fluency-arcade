import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Page } from "@playwright/test";

import { PACK, test as guest } from "../fixtures/guest";
import {
  accountChip,
  newPasswordPlayer,
  test as signedIn,
} from "../fixtures/signedIn";

const SESSION = "**/api/auth/get-session*";

/** How long the slow connection takes: well past the page's own first draw. */
const SLOW_MS = 1500;

/** A game's START, on its ready screen. */
const start = (page: Page) =>
  page.getByRole("button", { name: en.start, exact: true });

/** The addresses the page goes through from now on, without their queries. */
function watchAddresses(page: Page) {
  const seen: string[] = [];

  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) {
      seen.push(new URL(frame.url()).pathname);
    }
  });

  return seen;
}

signedIn(
  "on a slow connection a signed-in player stays on the address they opened, never sent to sign in",
  async ({ page }) => {
    await page.route(SESSION, async (route) => {
      await new Promise((answer) => setTimeout(answer, SLOW_MS));
      await route.continue();
    });

    const seen = watchAddresses(page);

    await page.goto(`/arcade?course=${PACK}`);
    await expect(accountChip(page)).toBeVisible();
    await page.goto("/level");
    await expect(
      page.getByText(en.levelCheck.title, { exact: true }),
    ).toBeVisible();
    await page.goto("/red-pen");
    await expect(start(page)).toBeVisible();
    expect(new Set(seen)).toEqual(new Set(["/arcade", "/level", "/red-pen"]));

    // A PLAY link goes from the first screen straight to its game.
    seen.length = 0;
    await page.goto(`/?course=${PACK}&game=avalanche-run`);
    await expect(start(page)).toBeVisible();
    expect(new Set(seen)).toEqual(new Set(["/", "/play/typing-race"]));
  },
);

signedIn(
  "a server that doesn't answer leaves no empty page, and its late answer opens the page asked for",
  async ({ page }) => {
    let answer = () => {};
    const late = new Promise<void>((resolve) => {
      answer = resolve;
    });

    await page.route(SESSION, async (route) => {
      await late;
      await route.continue();
    });

    const asked = page.waitForRequest(SESSION);

    await page.goto(`/arcade?course=${PACK}`);
    await asked;
    await page.clock.fastForward("00:10");
    await expect(page.getByLabel(en.account.email.email)).toBeVisible();
    answer();
    await expect(accountChip(page)).toBeVisible();
    await expect(page).toHaveURL(/\/arcade(\?|$)/);
  },
);

guest(
  "signed out, a page asks for a sign-in and opens after it",
  async ({ page }) => {
    const { email, password } = await newPasswordPlayer();

    await page.goto(`/arcade?course=${PACK}`);
    await page.getByLabel(en.account.email.email).fill(email);
    await page.getByLabel(en.account.email.password).fill(password);
    await page.keyboard.press("Enter");
    await expect(accountChip(page)).toBeVisible();
    await expect(page).toHaveURL(/\/arcade(\?|$)/);
  },
);
