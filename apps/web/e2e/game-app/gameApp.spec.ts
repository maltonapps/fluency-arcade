import { en } from "@fluency-arcade/core/i18n/en";
import {
  bestAddress,
  duelsAddress,
} from "@fluency-arcade/core/lib/apiAddresses";
import { ANOTHER_ACCOUNT } from "@fluency-arcade/core/lib/playedAsHeader";
import * as schema from "@fluency-arcade/server/schema";
import { expect, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";

import { fastForwardTo } from "../fixtures/duel";
import { test as guest } from "../fixtures/guest";
import { dispatchIme, macKoreanCalls, replayIme } from "../fixtures/macKorean";
import {
  newPasswordPlayer,
  signInNewPlayer,
  test as signedIn,
  testDb,
} from "../fixtures/signedIn";
import { t } from "../fixtures/text";

/** The website's PLAY link to Avalanche run in Korean. */
const PLAY_LINK = "/?course=ko-en&game=avalanche-run";

/** The website the game app was built with (`playwright.gameApp.config.ts`). */
const WEBSITE_URL = "http://localhost:3387";

/** What a wrong letter is written in: `colors.wrongInk` in `apps/mobile/src/theme/theme.ts`, which draws it. */
const WRONG_INK = "rgb(184, 32, 63)";

/** `fonts.pixelBold` in the same file. */
const PIXEL_FONT = "PixelifySans_700Bold";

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

/** The text's first `count` sentences, word by word. */
async function sentences(page: Page, count: number) {
  const shown = await words(page).allInnerTexts();
  const ends = shown.flatMap((word, i) => (/[.?!]$/.test(word) ? [i + 1] : []));

  return shown.slice(0, ends.at(count - 1));
}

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

/** The fonts the page has loaded; a missing stylesheet leaves the text in the browser's own. */
const loadedFonts = (page: Page) =>
  page.evaluate(() =>
    [...document.fonts]
      .filter((font) => font.status === "loaded")
      .map((font) => font.family.replaceAll('"', "")),
  );

/** The server's answer to the next game sent to word history. */
const savedDuel = (page: Page) =>
  page.waitForResponse(
    (answer) =>
      answer.url().endsWith(duelsAddress()) &&
      answer.request().method() === "POST",
  );

const wrongSeen = (page: Page) =>
  page.evaluate(() => (window as unknown as { e2eWrong: string[] }).e2eWrong);

guest.describe("signed out", () => {
  guest.use({ voiceLang });

  guest(
    "a PLAY link asks for a sign-in, then opens its game, and the session is only in the cookie",
    async ({ page, context }) => {
      const { email, password } = await newPasswordPlayer();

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
      await expect.poll(() => loadedFonts(page)).toContain(PIXEL_FONT);
      await watchForWrong(page);

      // A run goes to word history only once a whole gap sentence is typed, and a few hold two sentences.
      const [first, second, ...rest] = await sentences(page, 2);

      // Muted mid-run: the click leaves the cursor in the box.
      await page.getByRole("switch", { name: en.sound.buttonAria }).click();
      await expect(box(page)).toBeFocused();

      // The arrow key can't put the next letter in the wrong place.
      await box(page).pressSequentially(first.slice(0, 1));
      await page.keyboard.press("ArrowLeft");
      await box(page).pressSequentially(first.slice(1));
      await page.keyboard.press("Enter");
      await expect(box(page)).toBeFocused();
      await expect(accuracy(page, 100)).toBeVisible();
      expect(await wrongSeen(page)).toEqual([]);

      // Undo can't take finished words out of the box, to be counted again by a redo.
      const held = await box(page).inputValue();

      await page.keyboard.press("ControlOrMeta+z");
      await page.keyboard.press("ControlOrMeta+Shift+z");
      await expect(box(page)).toHaveValue(held);
      await expect(accuracy(page, 100)).toBeVisible();

      await box(page).pressSequentially(`나${second}`);
      await page.keyboard.press("Enter");
      await expect(box(page)).toBeFocused();
      await expect(accuracy(page, 50)).toBeVisible();
      expect(await wrongSeen(page)).not.toEqual([]);

      for (const word of rest) {
        await box(page).pressSequentially(`${word} `);
      }

      // Nothing more typed: the snow catches Stik.
      const history = savedDuel(page);
      const best = page.waitForResponse(
        (answer) =>
          answer.url().endsWith(bestAddress("ko-en", "typing-race")) &&
          answer.request().method() === "PUT",
      );

      await fastForwardTo(page, page.getByText(en.gameOver));
      expect((await history).ok()).toBe(true);
      expect((await best).ok()).toBe(true);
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
      const typed = shown.slice(0, 3);
      const type = browserName === "chromium" ? replayIme : dispatchIme;

      // The input method builds Hangul alone: a word with a . or ? is typed as it is.
      for (const word of typed) {
        if (/^[가-힣]+$/u.test(word)) {
          await type(page, macKoreanCalls(word));
        } else {
          await box(page).pressSequentially(`${word} `);
        }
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

  signedIn(
    "another account signed in from another page never sees the last one's best, nor is given its game",
    async ({ page, context, baseURL, signedIn: first }) => {
      await testDb.insert(schema.bestScore).values({
        userId: first.id,
        packId: "ko-en",
        minigameId: "typing-race",
        score: 77,
      });
      await play(page);
      await expect(page.getByText(t("race.best", { n: 77 }))).toBeVisible();

      // A run goes to word history only once a whole gap sentence is typed, and a few hold two sentences.
      for (const word of await sentences(page, 2)) {
        await box(page).pressSequentially(`${word} `);
      }

      // As a sign-out and a sign-in on the website leave it: another session, and no message to this page.
      await context.clearCookies();

      const second = await signInNewPlayer(context, baseURL ?? "");

      // The game left part way is sent as the first account's, and refused.
      const refused = savedDuel(page);

      await page.evaluate(() =>
        document.dispatchEvent(new Event("visibilitychange")),
      );
      await expect(page.getByText(t("race.best", { n: 77 }))).toBeHidden();
      expect((await refused).status()).toBe(ANOTHER_ACCOUNT);

      await page.goto(PLAY_LINK);
      await expect(page.getByText(t("race.best", { n: 0 }))).toBeVisible();
      expect(
        await testDb
          .select()
          .from(schema.duel)
          .where(eq(schema.duel.userId, second.id)),
      ).toEqual([]);
    },
  );

  signedIn(
    "a game finished after another tab changed the account isn't saved, and says so",
    async ({ page, context, baseURL, signedIn: first }) => {
      await play(page);

      // A run goes to word history only once a whole gap sentence is typed, and a few hold two sentences.
      for (const word of await sentences(page, 2)) {
        await box(page).pressSequentially(`${word} `);
      }

      // This page stays in front, so it isn't told.
      await context.clearCookies();

      const second = await signInNewPlayer(context, baseURL ?? "");
      const refused = savedDuel(page);

      await fastForwardTo(page, page.getByText(en.gameOver));
      expect((await refused).status()).toBe(ANOTHER_ACCOUNT);
      await expect(page.getByText(en.gameNotSaved)).toBeVisible();

      for (const { id } of [first, second]) {
        expect(
          await testDb.$count(schema.duel, eq(schema.duel.userId, id)),
        ).toBe(0);
        expect(
          await testDb.$count(
            schema.bestScore,
            eq(schema.bestScore.userId, id),
          ),
        ).toBe(0);
      }
    },
  );

  signedIn(
    "HOW TO PLAY is a dialog with its name, and an unknown address is the game's own page with a way back",
    async ({ page }) => {
      await page.goto(PLAY_LINK);
      await page.getByRole("button", { name: en.title.howTo }).click();
      await expect(
        page.getByRole("dialog", { name: en.title.howTo }),
      ).toBeVisible();

      for (const address of ["/nope/x", "/_sitemap"]) {
        await page.goto(address);
        await expect(
          page.getByRole("heading", { name: en.notFound.title }),
        ).toBeVisible();
      }

      await page.getByRole("button", { name: en.backToMenu }).click();
      await expect(page).toHaveURL("/");
    },
  );

  signedIn(
    "a website link to any screen opens in its course, and a page the website has opens there in the course being played",
    async ({ page }) => {
      await page.goto("/study/session?course=fr-en");
      await expect(page.getByLabel(en.study.board.title)).toBeVisible();

      await page.goto("/wordbook/progress");
      await expect(page).toHaveURL(
        `${WEBSITE_URL}/wordbook/progress?course=fr-en`,
      );
    },
  );

  signedIn(
    "the website's PRACTISE opens study mode in the direction it asks for, which the player can still change",
    async ({ page }) => {
      const direction = page.getByRole("combobox", {
        name: en.study.board.direction,
      });
      const type = page.getByRole("combobox", { name: en.study.board.type });

      await page.goto(
        "/study/session?deck=due&both=both&direction=toTarget&course=ko-en",
      );
      await expect(direction).toContainText(en.study.board.both);
      // Read once: the address no longer asks for it.
      await expect(page).toHaveURL("/study/session?deck=due&course=ko-en");

      // A drill has no BOTH: it plays in the direction asked for.
      await type.click();
      await page
        .getByRole("dialog")
        .getByText(en.modes["word-strike"].toUpperCase(), { exact: true })
        .click();
      await expect(direction).toContainText(
        t("study.board.way", { from: "EN", to: "KO" }),
      );
    },
  );
});
