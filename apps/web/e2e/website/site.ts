import { en } from "@fluency-arcade/core/i18n/en";
import * as schema from "@fluency-arcade/server/schema";
import {
  type Browser,
  type BrowserContext,
  expect,
  type Locator,
  type Page,
} from "@playwright/test";
import { eq } from "drizzle-orm";

import { PACK } from "../fixtures/guest";
import { seedHistory, WORDS, wrong } from "../fixtures/history";
import { expectHydrated } from "../fixtures/hydration";
import { givePremium } from "../fixtures/premium";
import { signInNewPlayer, testDb } from "../fixtures/signedIn";

/** `SITE_URL` in the website's `test` settings: its own address. */
export const SITE_URL = "http://localhost:3395";

/** `PLAY_URL` in the website's `test` settings. */
export const GAME_APP = "https://play.fluencyarcade.com";

/** The game app's premium screen, whose BACK returns to the website's page at `from`. */
export const premiumFrom = (from: string) =>
  `${GAME_APP}/premium?${new URLSearchParams({ from, course: PACK }).toString()}`;

/** SIGN IN in the page's own message opens the panel, and its × leaves the page as it was. */
export async function expectSignInPanel(page: Page) {
  const here = page.url();
  const signIn = page
    .getByRole("main")
    .getByRole("button", { name: en.account.signIn });

  await expectHydrated(signIn);
  await signIn.click();

  const panel = page.getByRole("dialog", { name: en.account.panelTitle });

  await expect(panel).toBeVisible();
  await panel.getByRole("button", { name: en.title.close }).click();
  await expect(panel).toBeHidden();
  await expect(page).toHaveURL(here);
}

/** Names the address `serveFailingApi.mts` answers 500 for. */
const FAIL_COOKIE = "better-auth.session_e2e_fail";

/** Makes the website's reads of `address` fail, until the function it gives back is called. */
export async function failRead(
  context: BrowserContext,
  baseURL: string | undefined,
  address: string,
) {
  await context.addCookies([
    {
      name: FAIL_COOKIE,
      value: encodeURIComponent(new URL(address, baseURL).pathname),
      url: baseURL,
    },
  ]);

  return () => context.clearCookies({ name: FAIL_COOKIE });
}

/** Presses `link` with its page's read held back: the page says it is loading and the link dims, until the read is let through. */
export async function expectHeldWhileLoading(page: Page, link: Locator) {
  const reads = (url: URL) => url.pathname.endsWith(".data");
  const loading = page
    .getByRole("status")
    .getByText(en.nav.loading, { exact: true });
  const dimmed = () =>
    link.evaluate((el) => {
      for (let at: Element | null = el; at; at = at.parentElement) {
        if (getComputedStyle(at).opacity !== "1") {
          return true;
        }
      }

      return false;
    });
  const here = page.url();
  let letThrough = () => {};
  const held = new Promise<void>((resolve) => {
    letThrough = resolve;
  });

  await page.route(reads, async (route) => {
    await held;
    await route.continue();
  });
  await expect(loading).toBeHidden();
  expect(await dimmed()).toBe(false);
  await link.click();
  await expect(loading).toBeVisible();
  expect(await dimmed()).toBe(true);
  expect(page.url()).toBe(here);
  letThrough();
  await expect(page).not.toHaveURL(here);
  await page.unroute(reads);
}

/** Two players, each missing a word of their own, ask for a page at once, five times: each answer names its own player and word, never the other's. */
export async function expectOwnPages(
  browser: Browser,
  baseURL = "",
  pathOf: (word: { id: string }) => string,
) {
  // Long words, so neither is part of another word.
  const missed = [...WORDS]
    .sort((a, b) => b.target.length - a.target.length)
    .slice(0, 2);
  const players = await Promise.all(
    missed.map(async (word, n) => {
      const context = await browser.newContext({ baseURL });
      const { id } = await signInNewPlayer(context, baseURL);
      const name = `Player ${["One", "Two"][n]}`;

      await testDb
        .update(schema.user)
        .set({ name })
        .where(eq(schema.user.id, id));
      await givePremium(id);
      await seedHistory(
        id,
        [4, 3, 2, 1].map((daysAgo) => ({ daysAgo, rounds: [wrong(word)] })),
      );

      return { context, path: pathOf(word), own: [name, word.target] };
    }),
  );
  const answers = await Promise.all(
    Array.from({ length: 5 }).flatMap(() =>
      players.map(async ({ context, path, own }) => {
        const answer = await context.request.get(path);

        return { own, html: await answer.text() };
      }),
    ),
  );

  for (const { own, html } of answers) {
    for (const mark of players.flatMap((p) => p.own)) {
      expect(html.includes(mark), mark).toBe(own.includes(mark));
    }
  }

  await Promise.all(players.map(({ context }) => context.close()));
}
