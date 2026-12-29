import { MATCH, RULES } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { duelsAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { expect, type Locator, type Page } from "@playwright/test";

import { LANGS, meaningsOf, sentenceWords } from "../fixtures/answers";
import { fastForwardTo, hearts } from "../fixtures/duel";
import { PACK } from "../fixtures/guest";
import { test } from "../fixtures/signedIn";
import { smallestType, wordsInside } from "../fixtures/wordsInside";

const start = (page: Page) =>
  page.getByRole("button", { name: en.start, exact: true });

const gameOver = (page: Page) => page.getByText(en.gameOver, { exact: true });

/** Matching pairs' tiles, a pair that has left the board not counted. */
const tiles = (page: Page) =>
  page.getByRole("group", { name: en.matchBoardLabel }).getByRole("button");

const bank = (page: Page) =>
  page.getByRole("group", { name: en.sentence.tileRow });

/** Sentence building's words still to place: CHECK ends their row. */
const left = (page: Page) =>
  bank(page).getByRole("button").filter({ hasNotText: en.sentence.check });

const check = (page: Page) =>
  page.getByRole("button", { name: en.sentence.check });

/** The words placed so far. */
const placed = (page: Page) =>
  page.getByRole("group", { name: en.sentence.answerRow }).getByRole("button");

/** Opens a game in `course`, a practice duel of `items` where given, up to its START, which has the focus. */
async function open(page: Page, game: string, course = PACK, items?: string) {
  await page.goto(`/?course=${course}`);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("word-duel:pack")))
    .toBe(course);
  await page.goto(
    `/play/${game}${items ? `?practice=${encodeURIComponent(items)}` : ""}`,
  );
  await expect(start(page)).toBeFocused();
}

/** Tiles to a row on a desktop's board. */
const COLUMNS = 4;

/** The keys from one place on a full board to another. */
const path = (from: number, to: number) => {
  const across = (to % COLUMNS) - (from % COLUMNS);
  const down = Math.floor(to / COLUMNS) - Math.floor(from / COLUMNS);

  return [
    ...Array<string>(Math.abs(across)).fill(
      across > 0 ? "ArrowRight" : "ArrowLeft",
    ),
    ...Array<string>(Math.abs(down)).fill(down > 0 ? "ArrowDown" : "ArrowUp"),
  ];
};

/** Each tile's words, and the language they are in. */
const read = (page: Page) =>
  tiles(page).evaluateAll((all) =>
    all.map((tile) => ({
      text: tile.textContent,
      lang: tile.querySelector("[lang]")?.getAttribute("lang"),
    })),
  );

/** The places of a word and of its own meaning, and of a meaning that isn't its own. */
async function pairs(page: Page) {
  const board = await read(page);
  const word = board.findIndex(
    ({ text, lang }) =>
      lang === LANGS.target &&
      board.some(
        (t) => t.lang === LANGS.base && meaningsOf(text).includes(t.text),
      ),
  );
  const meanings = meaningsOf(board[word]?.text ?? "");
  const isMeaning = (own: boolean) =>
    board.findIndex(
      ({ text, lang }) =>
        lang === LANGS.base && meanings.includes(text) === own,
    );

  return { word, meaning: isMeaning(true), other: isMeaning(false) };
}

test("Matching pairs by keyboard: the arrows move between the cards, Escape lets go of one, and a pair is made with Enter, up to game over and START again", async ({
  page,
}) => {
  await open(page, "matching-pairs");
  await page.keyboard.press("Enter");
  await expect(tiles(page).first()).toBeFocused();
  await expect(tiles(page)).toHaveCount(2 * MATCH.pairsPerBoard);

  // Four to a row: the fifth is under the first.
  await page.keyboard.press("ArrowDown");
  await expect(tiles(page).nth(COLUMNS)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(tiles(page).first()).toBeFocused();

  const picked = page.locator("[aria-pressed='true']");

  await page.keyboard.press("Enter");
  await expect(picked).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(picked).toHaveCount(0);
  // Never BACK in a round.
  await page.keyboard.press("Escape");
  await expect(tiles(page).first()).toBeFocused();

  const { word, meaning } = await pairs(page);

  for (const key of [...path(0, word), "Enter", ...path(word, meaning)]) {
    await page.keyboard.press(key);
  }

  await expect(tiles(page).nth(meaning)).toBeFocused();
  await page.keyboard.press("Enter");

  // The pair leaves with the focused tile: the first one left takes the focus.
  await expect(tiles(page)).toHaveCount(2 * MATCH.pairsPerBoard - 2);
  await expect(tiles(page).first()).toBeFocused();
  await expect(hearts(page, RULES.startHearts)).toBeVisible();

  // A wrong pair costs a heart, and the focus stays where it was.
  const next = await pairs(page);

  await tiles(page).nth(next.word).focus();
  await page.keyboard.press("Enter");
  await tiles(page).nth(next.other).focus();
  await page.keyboard.press("Enter");
  await expect(hearts(page, RULES.startHearts - 1)).toBeVisible();
  await expect(tiles(page).nth(next.other)).toBeFocused();

  const saved = page.waitForResponse(
    (answer) =>
      answer.url().endsWith(duelsAddress()) &&
      answer.request().method() === "POST",
  );

  await fastForwardTo(page, gameOver(page));
  expect((await saved).ok()).toBe(true);
  await expect(start(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(tiles(page).first()).toBeFocused();
  await expect(hearts(page, RULES.startHearts)).toBeVisible();
});

/** Places the round's words by their numbers, in the sentence's order or back to front. */
async function build(page: Page, order: "right" | "reversed") {
  await expect(left(page).first()).toBeFocused();

  const shown = await left(page).allInnerTexts();
  const asked = await page
    .locator(`div[lang='${LANGS.base}'] div[lang='${LANGS.base}']`)
    .innerText();
  const words = sentenceWords(asked, shown);

  for (const word of order === "right" ? words : words.reverse()) {
    const at = shown.indexOf(word);

    await page.keyboard.press(String((at + 1) % 10));
    shown.splice(at, 1);
    await expect(left(page)).toHaveCount(shown.length);
  }

  await expect(check(page)).toBeFocused();
}

test("Sentence building by keyboard: numbers place the words, Backspace takes one back and Enter checks", async ({
  page,
}) => {
  await open(page, "sentence-building");
  await page.keyboard.press("Enter");
  await expect(left(page).first()).toBeFocused();

  const first = await left(page).first().innerText();

  // By its number, and the focus goes on to the next.
  await page.keyboard.press("1");
  await expect(placed(page)).toHaveCount(1);
  await expect(left(page).first()).toBeFocused();
  await expect(left(page).first()).not.toHaveText(first);
  await page.keyboard.press("Backspace");
  await expect(placed(page)).toHaveCount(0);
  await expect(left(page).first()).toBeFocused();
  await expect(left(page).first()).toHaveText(first);

  await build(page, "right");
  await page.keyboard.press("Enter");
  await expect(page.getByText(en.wrong)).toBeHidden();
  await expect(placed(page)).toHaveCount(0);
  await expect(hearts(page, RULES.startHearts)).toBeVisible();

  await build(page, "reversed");
  await page.keyboard.press("Enter");
  await expect(page.getByText(en.wrong)).toBeVisible();
  await expect(hearts(page, RULES.startHearts - 1)).toBeVisible();

  await fastForwardTo(page, gameOver(page));
  await expect(start(page)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL("/arcade");
});

/** Practice duels of items with long words, or long readings, in their course. */
const LONG_WORDS = [
  { course: "ko-en", items: "크리스마스.christmas 환승하다.transfer" },
  {
    course: "zh-en",
    items: "公共汽车.bus 公交车站.bus-stop 误会.misunderstanding",
  },
  {
    course: "pl-en",
    items: "niebezpieczeństwo.danger rozmowa-kwalifikacyjna.job-interview",
  },
];

/** A phone's layout ends at 600; a tablet held upright, one on its side, a desktop and a laptop's short window. */
const WINDOWS = [
  { width: 600, height: 800 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1366, height: 608 },
];

/** Every one of `buttons` has its words whole inside it, at a size that can be read. */
async function expectWhole(buttons: Locator) {
  await expect(buttons.first()).toBeVisible();

  for (const button of await buttons.all()) {
    await expect.poll(() => wordsInside(button)).toBe(true);
    expect(await smallestType(button)).toBeGreaterThanOrEqual(11);
  }
}

for (const { course, items } of LONG_WORDS) {
  test(`Matching pairs' long words are whole on every desktop layout, in ${course}`, async ({
    page,
  }) => {
    await open(page, "matching-pairs", course, items);
    await page.keyboard.press("Enter");
    await expect(tiles(page).first()).toBeFocused();
    await page.evaluate(() => document.fonts.ready);

    for (const window of WINDOWS) {
      await page.setViewportSize(window);
      await expectWhole(tiles(page));
    }
  });
}

test("Sentence building's CHECK stays clear of the words, and still, on every desktop layout", async ({
  page,
}) => {
  await open(page, "sentence-building", "fr-en", "l'ambulance.ambulance");
  await page.keyboard.press("Enter");
  await expect(left(page).first()).toBeFocused();
  await page.evaluate(() => document.fonts.ready);

  for (const window of WINDOWS) {
    await page.setViewportSize(window);
    await expect
      .poll(async () => {
        const corner = await check(page).boundingBox();
        const words = await Promise.all(
          (await left(page).all()).map((word) => word.boundingBox()),
        );

        return (
          corner !== null &&
          words.every(
            (word) =>
              word !== null &&
              word.width > 0 &&
              (word.x + word.width <= corner.x ||
                word.y + word.height <= corner.y),
          )
        );
      })
      .toBe(true);
  }

  const before = await check(page).boundingBox();

  await page.keyboard.press("1");
  await expect(placed(page)).toHaveCount(1);
  expect(await check(page).boundingBox()).toEqual(before);
});
