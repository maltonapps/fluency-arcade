import { randomUUID } from "node:crypto";

import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Page } from "@playwright/test";
import { hashPassword } from "better-auth/crypto";

import * as schema from "../../src/server/schema";
import { fastForwardTo } from "../fixtures/duel";
import { test as guest } from "../fixtures/guest";
import { dispatchIme, macKoreanCalls, replayIme } from "../fixtures/macKorean";
import { PLAYER_NAME, test as signedIn, testDb } from "../fixtures/signedIn";
import { t } from "../fixtures/text";

/** The website's PLAY link to Avalanche run in Korean. */
const PLAY_LINK = "/?course=ko-en&game=avalanche-run";

/** What a wrong letter is written in: `colors.wrongInk` in `apps/mobile/src/theme/theme.ts`, which draws it. */
const WRONG_INK = "rgb(184, 32, 63)";

const voiceLang = "ko-KR";

const start = (page: Page) =>
  page.getByRole("button", { name: en.start, exact: true });

/** The box the text is typed in. */
const box = (page: Page) =>
  page.getByRole("textbox", { name: en.race.inputLabel });

/** The text's words, each in an element of its own; none before GO. */
const words = (page: Page) => page.locator("[lang='ko'] > div > div");

const accuracy = (page: Page, n: number) =>
  page.getByRole("img", { name: t("race.accuracyAria", { n }) });

/** Opens Avalanche run from its PLAY link and starts it with Enter, as START has the focus; ends at GO. */
async function play(page: Page) {
  await page.goto(PLAY_LINK);
  await expect(start(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(words(page).first()).toBeVisible();
  await expect(box(page)).toBeFocused();
}

/** Keeps in `window.e2eWrong` every letter the page draws as wrong from now on, however briefly. */
const watchForWrong = (page: Page) =>
  page.evaluate((ink) => {
    const wrong: string[] = [];

    Object.assign(window, { e2eWrong: wrong });
    new MutationObserver(() => {
      for (const el of document.querySelectorAll("[lang='ko'] *")) {
        if (getComputedStyle(el).color === ink) {
          wrong.push(el.textContent);
        }
      }
    }).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    });
  }, WRONG_INK);

const wrongSeen = (page: Page) =>
  page.evaluate(() => (window as unknown as { e2eWrong: string[] }).e2eWrong);

guest.describe("signed out", () => {
  guest.use({ voiceLang });

  guest(
    "a PLAY link asks for a sign-in, then opens its game, and the session is only in the cookie",
    async ({ page, context }) => {
      const id = randomUUID();
      const email = `${id}@e2e.invalid`;
      const password = "first-pass-1";

      await testDb
        .insert(schema.user)
        .values({ id, name: PLAYER_NAME, email, emailVerified: true });
      await testDb.insert(schema.account).values({
        id: randomUUID(),
        accountId: id,
        providerId: "credential",
        userId: id,
        password: await hashPassword(password),
      });

      await page.goto(PLAY_LINK);
      await page.getByLabel(en.account.email.email).fill(email);
      await page.getByLabel(en.account.email.password).fill(password);
      await page.keyboard.press("Enter");
      await expect(start(page)).toBeFocused();

      const session = (await context.cookies()).find((cookie) =>
        cookie.name.endsWith("session_token"),
      );
      const token = decodeURIComponent(session?.value ?? "").split(".")[0];
      const stored = await page.evaluate(() =>
        JSON.stringify([localStorage, sessionStorage]),
      );

      expect(session?.httpOnly).toBe(true);
      expect(token).not.toBe("");
      expect(stored).not.toContain(token);

      // Still signed in on the next visit.
      await page.reload();
      await expect(start(page)).toBeFocused();
    },
  );
});

signedIn.describe("signed in", () => {
  signedIn.use({ voiceLang });

  signedIn(
    "a round of Avalanche run: Enter keeps the cursor in the box, the game is saved and START plays again",
    async ({ page }) => {
      await play(page);
      await watchForWrong(page);

      const [first, second] = await words(page).allInnerTexts();

      // The arrow key can't put the next letter in the wrong place.
      await box(page).pressSequentially(first.slice(0, 1));
      await page.keyboard.press("ArrowLeft");
      await box(page).pressSequentially(first.slice(1));
      await page.keyboard.press("Enter");
      await expect(box(page)).toBeFocused();
      await expect(accuracy(page, 100)).toBeVisible();
      expect(await wrongSeen(page)).toEqual([]);

      await box(page).pressSequentially(`나${second}`);
      await page.keyboard.press("Enter");
      await expect(box(page)).toBeFocused();
      await expect(accuracy(page, 50)).toBeVisible();
      expect(await wrongSeen(page)).not.toEqual([]);

      // Nothing more typed: the snow catches Stik.
      const saved = page.waitForResponse(
        (answer) =>
          answer.url().includes("/api/") &&
          answer.request().method() === "POST",
      );

      await fastForwardTo(page, page.getByText(en.gameOver));
      expect((await saved).ok()).toBe(true);
      await expect(page.getByText(en.newBest)).toBeVisible();
      await expect(start(page)).toBeFocused();

      await page.keyboard.press("Enter");
      await expect(box(page)).toBeFocused();
      await expect(page.getByText(/^BEST [1-9]\d* WPM$/)).toBeVisible();
    },
  );

  signedIn(
    "a syllable being built is never marked wrong, and its Space finishes the word once",
    async ({ page, browserName }) => {
      await play(page);
      await watchForWrong(page);

      const shown = await words(page).allInnerTexts();
      // The input method's calls are for Hangul alone: up to the first word with a . or ?.
      const end = shown.findIndex((word) => !/^[가-힣]+$/u.test(word));
      const typed = shown.slice(0, Math.min(3, end));
      const type = browserName === "chromium" ? replayIme : dispatchIme;

      expect(typed.length).toBeGreaterThan(0);

      for (const word of typed) {
        await type(page, macKoreanCalls(word));
      }

      await expect(
        page.getByRole("img", {
          name: /^[1-9]\d* words? per minute$/,
        }),
      ).toBeVisible();
      expect(await wrongSeen(page)).toEqual([]);

      // Each word was finished, and only once: the next one takes the next word's first letter.
      await box(page).pressSequentially(shown[typed.length]);
      await page.keyboard.press("Enter");
      await expect(accuracy(page, 100)).toBeVisible();
      expect(await wrongSeen(page)).toEqual([]);
    },
  );
});
