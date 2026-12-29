import { RULES } from "@fluency-arcade/core/config/game";
import { redPenGaps } from "@fluency-arcade/core/features/red-pen/redPenRounds";
import { en } from "@fluency-arcade/core/i18n/en";
import { duelsAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { expect, type Locator, type Page } from "@playwright/test";

import { chip, chipName } from "../fixtures/chips";
import { fastForwardTo, hearts } from "../fixtures/duel";
import { PACK } from "../fixtures/guest";
import { allGood, sentenceOf, tiles } from "../fixtures/redPen";
import { answers, liveAnswer, nextSign, readSign } from "../fixtures/roadSigns";
import { test } from "../fixtures/signedIn";
import { smallestType, wordsInside } from "../fixtures/wordsInside";

const FULL = RULES.startHearts;

const start = (page: Page) =>
  page.getByRole("button", { name: en.start, exact: true });

const gameOver = (page: Page) => page.getByText(en.gameOver, { exact: true });

/** HARD's three options for the fix. */
const fixes = (page: Page) =>
  page.getByRole("group", { name: en.redPen.fixAria }).getByRole("button");

/** The word on the sign passing by, not the card that names it after the answer. */
const sign = (page: Page, pack: LanguagePack) =>
  page
    .locator(
      `xpath=//body//div[@lang="${pack.meta.target.code}"][not(ancestor::*[@aria-live])]`,
    )
    .first();

/** Opens a game in `course` at `difficulty`, chosen by its chip's key, up to its START, which has the focus. */
async function open(
  page: Page,
  game: "red-pen" | "road-signs",
  course = PACK,
  difficulty: keyof typeof en.difficulty.names = "normal",
) {
  await page.goto(`/?course=${course}`);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("word-duel:pack")))
    .toBe(course);
  await page.goto(`/${game}`);
  await expect(start(page)).toBeFocused();

  const name = chipName(en.difficulty.label, en.difficulty.names[difficulty]);
  const setting = chip(page, en.difficulty.label);

  await expect(async () => {
    if ((await setting.getAttribute("aria-label")) !== name) {
      await page.keyboard.press("1");
    }

    await expect(setting).toHaveAccessibleName(name, { timeout: 500 });
  }).toPass();

  return loadPack(course);
}

/** The sentence on the board, once its first tile has the focus. */
async function sentence(page: Page, pack: LanguagePack) {
  await fastForwardTo(page, tiles(page).first().and(page.locator(":focus")));

  const shown = await tiles(page).evaluateAll((all) =>
    all.map((tile) => tile.getAttribute("aria-label") ?? ""),
  );

  return sentenceOf(
    redPenGaps(pack),
    shown,
    await page.locator("body").innerText(),
  );
}

/** The first sentence with a wrong word, any right ones before it answered by ALL GOOD's key. */
async function wrongSentence(page: Page, pack: LanguagePack) {
  let board = await sentence(page, pack);

  while (board.wrong === null) {
    await page.keyboard.press("0");
    await expect(allGood(page)).toBeDisabled();
    board = await sentence(page, pack);
  }

  return { ...board, wrong: board.wrong };
}

test("Red pen on HARD by keyboard: the arrows move between the words, a number picks one and its fix, 0 is ALL GOOD, up to game over and START again", async ({
  page,
}) => {
  const pack = await open(page, "red-pen", PACK, "hard");

  await page.keyboard.press("Enter");

  await sentence(page, pack);
  await page.keyboard.press("ArrowRight");
  await expect(tiles(page).nth(1)).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(tiles(page).first()).toBeFocused();
  // Never BACK in a round.
  await page.keyboard.press("Escape");
  await expect(tiles(page).first()).toBeFocused();

  const board = await wrongSentence(page, pack);

  await page.keyboard.press(String(board.wrong + 1));
  await expect(fixes(page)).toHaveCount(3);

  // The option on the board is greyed: the focus starts on the first that can be picked.
  const options = board.gap.options;
  const shown = (await fixes(page).allInnerTexts()).map(
    (text) => text.trim().split("\n").at(-1) ?? "",
  );

  expect([...shown].sort()).toEqual([...options].sort());
  await expect(fixes(page).nth(shown.indexOf(board.filling))).toBeDisabled();
  await expect(
    fixes(page).nth(shown.findIndex((option) => option !== board.filling)),
  ).toBeFocused();
  await page.keyboard.press(String(shown.indexOf(board.gap.answer) + 1));
  await expect(fixes(page)).toHaveCount(0);
  await expect(hearts(page, FULL)).toBeVisible();

  // A wrong answer costs a heart.
  const next = await sentence(page, pack);

  await page.keyboard.press(next.wrong === null ? "1" : "0");
  await expect(hearts(page, FULL - 1)).toBeVisible();

  const saved = page.waitForResponse(
    (answer) =>
      answer.url().endsWith(duelsAddress()) &&
      answer.request().method() === "POST",
  );

  await fastForwardTo(page, gameOver(page));
  expect((await saved).ok()).toBe(true);
  await expect(start(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await sentence(page, pack);
  await expect(hearts(page, FULL)).toBeVisible();
});

for (const { reducedMotion, transform } of [
  {
    reducedMotion: "no-preference",
    transform: "matrix(1, 0, 0, 1, 0, -4)",
  },
  { reducedMotion: "reduce", transform: "none" },
] as const) {
  test(`a word of Red pen under the focus or the mouse lifts, but not with reduced motion: ${reducedMotion}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });

    const pack = await open(page, "red-pen");

    await page.keyboard.press("Enter");
    await sentence(page, pack);
    await expect(tiles(page).first()).toHaveCSS("transform", transform);

    const second = tiles(page).nth(1);

    await second.hover();
    // The lift's own shadow: the mouse is on it.
    await expect(second).toHaveCSS("box-shadow", /0px 8px 0px/);
    await expect(second).toHaveCSS("transform", transform);
  });
}

test("Road signs by keyboard: a sign passes, the first answer has the focus, and a number or Enter picks one, up to game over and BACK", async ({
  page,
}) => {
  const pack = await open(page, "road-signs");

  await page.keyboard.press("Enter");

  const won = await nextSign(page, pack, sign(page, pack));

  await expect(answers(page).first()).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(answers(page).nth(1)).toBeFocused();
  await page.keyboard.press(String(won.right + 1));
  await expect(answers(page).nth(won.right)).toBeDisabled();
  await expect(hearts(page, FULL)).toBeVisible();

  const lost = await nextSign(page, pack, sign(page, pack));

  await answers(page).nth(lost.wrong).focus();
  await page.keyboard.press("Enter");
  await expect(hearts(page, FULL - 1)).toBeVisible();

  await fastForwardTo(page, gameOver(page));
  await expect(start(page)).toBeFocused();
  // BACK leaves game over for the ready screen, then the game.
  await page.keyboard.press("Escape");
  await expect(gameOver(page)).toBeHidden();
  await expect(start(page)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL("/arcade");
});

test("a resize in a run keeps its sentence, its hearts and the word picked", async ({
  page,
}) => {
  const pack = await open(page, "red-pen", PACK, "hard");

  await page.keyboard.press("Enter");

  const board = await wrongSentence(page, pack);
  const words = await tiles(page).allTextContents();

  await page.keyboard.press(String(board.wrong + 1));
  await expect(fixes(page)).toHaveCount(3);

  // To a tablet's, a phone's and back.
  for (const width of [768, 480, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(fixes(page)).toHaveCount(3);
    await expect(fixes(page).first()).toBeInViewport({ ratio: 1 });
    await expect(hearts(page, FULL)).toBeVisible();
  }

  expect(
    (await tiles(page).allTextContents()).map((text) =>
      text.replace(/\d$/, ""),
    ),
  ).toEqual(words.map((text) => text.replace(/\d$/, "")));
});

test("a resize while a sign passes keeps the sign", async ({ page }) => {
  const pack = await open(page, "road-signs");

  await page.keyboard.press("Enter");

  const word = await readSign(page, pack, sign(page, pack));

  await page.setViewportSize({ width: 768, height: 1024 });
  await expect(sign(page, pack)).toHaveText(word);
  await expect(hearts(page, FULL)).toBeVisible();
});

/** A phone's layout ends at 600; a tablet held upright, one on its side, a desktop and a laptop's short window. */
const WINDOWS = [
  { width: 600, height: 800 },
  { width: 620, height: 800 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1366, height: 608 },
];

/** Every one of `buttons` has its words whole inside it, at a size that can be read, on every desktop layout. */
async function expectWhole(page: Page, buttons: Locator) {
  await page.evaluate(() => document.fonts.ready);

  for (const window of WINDOWS) {
    await page.setViewportSize(window);

    for (const button of await buttons.all()) {
      await expect.poll(() => wordsInside(button)).toBe(true);
      expect(await smallestType(button)).toBeGreaterThanOrEqual(11);
    }
  }
}

for (const course of ["de-en", "pl-en", "ja-en"]) {
  test(`the words and the answers are whole on every desktop layout, in ${course}`, async ({
    page,
  }) => {
    const pack = await open(page, "red-pen", course);

    await page.keyboard.press("Enter");
    await sentence(page, pack);
    await expectWhole(page, tiles(page));

    await open(page, "road-signs", course);
    await page.keyboard.press("Enter");
    await readSign(page, pack, sign(page, pack));
    await fastForwardTo(page, liveAnswer(page));
    await expectWhole(page, answers(page));
  });
}
