import { LETTER_SOUP } from "@fluency-arcade/core/config/letterSoup";
import { hideableWords } from "@fluency-arcade/core/features/letter-soup/soupWords";
import { buildRound } from "@fluency-arcade/core/game/minigames/word-strike/wordStrikeRounds";
import type { Difficulty } from "@fluency-arcade/core/game/types";
import { en } from "@fluency-arcade/core/i18n/en";
import { withoutClarifier } from "@fluency-arcade/core/lib/matching";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { expect, type Page } from "@playwright/test";

import { animationsEnded } from "./fixtures/animations";
import { chip, setChip } from "./fixtures/chips";
import { band, fastForwardTo, gameOver, hearts } from "./fixtures/duel";
import { PACK, test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { t } from "./fixtures/text";

/**
 * Letter soup (#1290): every run deals random pots (#1327), so the tests
 * read each pot off the page and find where its clues' words hide. Played
 * as a guest.
 */

/** Longer than any NORMAL bowl's time, then one beat of the run clock: TIME UP. */
const BOWL_MS = LETTER_SOUP.pots.normal.timeMs + 200;

/** The pot's letters once a bowl is dealt, in rows. */
const letters = (page: Page, side: number) =>
  page
    .getByRole("group", { name: t("letterSoup.potAria", { side }) })
    .getByRole("button");

/** A bowl's clues, in the pot's order. */
const clues = (page: Page) =>
  page
    .getByRole("list", { name: en.letterSoup.cluesLabel })
    .getByRole("listitem");

/** The ticks of the clues whose words are found. */
const found = (page: Page) =>
  clues(page).getByText(en.letterSoup.clueFound, { exact: true });

/** A clue's word in the pot: the cells it reads along, and the word as its clue shows it. */
interface Hidden {
  cells: number[];
  word: string;
}

/** The cells `word` reads along in a pot of `side`, across, down or (HARD) diagonally down; undefined when it isn't there. */
function lineOf(
  pot: readonly string[],
  side: number,
  word: readonly string[],
  diagonal: boolean,
): number[] | undefined {
  const steps = [[0, 1], [1, 0], ...(diagonal ? [[1, 1]] : [])];

  for (let from = 0; from < pot.length; from++) {
    for (const [down, across] of steps) {
      const row = Math.floor(from / side);
      const column = from % side;
      const fits =
        row + down * (word.length - 1) < side &&
        column + across * (word.length - 1) < side;
      const cells = word.map(
        (_, i) => (row + down * i) * side + column + across * i,
      );

      if (fits && cells.every((cell, i) => pot[cell] === word[i])) {
        return cells;
      }
    }
  }

  return undefined;
}

/** A clue's text without its spaces: Safari reads none between a meaning and the note set under it. */
const unspaced = (text: string) => text.replace(/\s+/g, "");

/** Where each clue's word hides in the pot on the page, in the clues' order. */
async function hiddenWords(
  page: Page,
  difficulty: Difficulty,
): Promise<Hidden[]> {
  const pack = await loadPack(PACK);
  const { side, diagonal } = LETTER_SOUP.pots[difficulty];
  const pot = (await letters(page, side).allInnerTexts()).map((l) => l.trim());
  // A clue reads as its meaning, with its word after it on EASY.
  const asked = (await clues(page).allInnerTexts()).map((clue) =>
    clue.trim().replace(/\s+/g, " "),
  );
  const words = hideableWords(pack).map((word) => {
    const round = buildRound(
      pack,
      { direction: "toTarget", difficulty },
      word.item,
    );

    return {
      letters: word.letters,
      meaning: round.prompt.text,
      word: withoutClarifier(round.reveal.text),
    };
  });

  return asked.map((clue) => {
    for (const { letters: hid, meaning, word } of words) {
      const cells =
        [meaning, `${meaning} ${word}`].some(
          (text) => unspaced(text) === unspaced(clue),
        ) && lineOf(pot, side, hid, diagonal);

      if (cells) {
        return { cells, word };
      }
    }

    throw new Error(`No word of the pack hides in the pot for "${clue}".`);
  });
}

/** Two letters in a row that no hidden word starts and ends on: a wrong pick. */
function wrongPick(hidden: readonly Hidden[], side: number): [number, number] {
  const hides = (from: number, to: number) =>
    hidden.some((h) => h.cells[0] === from && h.cells.at(-1) === to);

  for (let from = 0; from + 1 < side; from++) {
    if (!hides(from, from + 1)) {
      return [from, from + 1];
    }
  }

  throw new Error("Every pair of the first row is a hidden word.");
}

/** Opens Letter soup's ready screen. */
async function openSoup(page: Page) {
  await page.clock.install();
  await page.goto("/arcade/letter-soup");
  await expectHydrated(page.getByRole("button", { name: en.start }));
}

test("a random pot found by keyboard up to BOWL 2, then the run lost, and a different pot on the next run", async ({
  page,
  isMobile,
}) => {
  const { side } = LETTER_SOUP.pots.normal;
  const cells = letters(page, side);

  await openSoup(page);
  // Paused before START, as Avalanche run's test is: from here the clock only
  // moves when the test moves it, so a band stays up until it is read. The
  // ready screen runs no clock, and no runner takes a minute to get here.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 60_000));
  await page.getByRole("button", { name: en.start }).click();

  // The countdown, then the lid lifts on the first pot.
  await fastForwardTo(page, cells.first());

  const firstPot = await cells.allInnerTexts();
  const first = await hiddenWords(page, "normal");

  // A phone taps a letter; a keyboard walks the pot's focus there with the arrow keys and presses Enter.
  let at = 0;
  const press = async (cell: number) => {
    if (isMobile) {
      await cells.nth(cell).click();

      return;
    }

    const rows = Math.floor(cell / side) - Math.floor(at / side);
    const columns = (cell % side) - (at % side);

    for (let i = 0; i < Math.abs(rows); i++) {
      await page.keyboard.press(rows > 0 ? "ArrowDown" : "ArrowUp");
    }

    for (let i = 0; i < Math.abs(columns); i++) {
      await page.keyboard.press(columns > 0 ? "ArrowRight" : "ArrowLeft");
    }

    await expect(cells.nth(cell)).toBeFocused();
    await page.keyboard.press("Enter");
    at = cell;
  };

  if (!isMobile) {
    await expect(cells.first()).toBeFocused();
  }

  // Two letters that aren't a word: nothing is found and no heart breaks.
  const [from, to] = wrongPick(first, side);

  await press(from);
  await expect(cells.nth(from)).toHaveAttribute("aria-pressed", "true");
  await press(to);
  await expect(cells.nth(from)).toHaveAttribute("aria-pressed", "false");
  await expect(found(page)).toHaveCount(0);
  await expect(hearts(page, LETTER_SOUP.hearts)).toBeVisible();

  // Each word by its first letter, then its last: its clue is ticked and shows the word.
  for (const [i, { cells: word, word: shown }] of first.entries()) {
    const last = word[word.length - 1];

    // A random pot can start a word on the letter that just ended one. Pressed again, that letter
    // holds nothing until another is pressed, so another is held and let go first.
    if (i > 0 && word[0] === first[i - 1].cells.at(-1)) {
      await press(last);
      await press(last);
    }

    await press(word[0]);
    await press(last);
    await expect(found(page)).toHaveCount(i + 1);
    await expect(clues(page).nth(i)).toContainText(shown);
  }

  // The last word clears the bowl: BOWL 2's band, then its pot.
  await expect(band(page, t("letterSoup.bowl", { n: 2 }))).toBeVisible();
  await page.clock.fastForward(LETTER_SOUP.bowlBandMs + 200);
  await expect(found(page)).toHaveCount(0);
  const score = await page
    .getByRole("img", { name: new RegExp(`^${en.score} `) })
    .innerText();

  expect(Number(score)).toBeGreaterThan(LETTER_SOUP.bowlPoints);

  // Three bowls run out: TIME UP, a heart breaks and every word left shows, and the last heart ends the run.
  let left = 0;

  const leftClues = clues(page).getByText(en.letterSoup.clueLeft, {
    exact: true,
  });

  for (let lost = 1; lost <= LETTER_SOUP.hearts; lost++) {
    // A fresh bowl is up: none of its words shows as left yet.
    await expect(leftClues).toHaveCount(0);

    const words = await clues(page).count();

    left += words;
    await page.clock.fastForward(BOWL_MS);
    await expect(band(page, en.timeUp)).toBeVisible();
    await expect(hearts(page, LETTER_SOUP.hearts - lost)).toBeVisible();
    await expect(leftClues).toHaveCount(words);
    await page.clock.fastForward(LETTER_SOUP.timeUpMs + 200);
  }

  // Game over: the score, the words left, and the pack's phrase where every game's is. Nothing of a daily bowl.
  await expect(gameOver(page)).toContainText(
    t("letterSoup.result", { score, bowls: 1 }),
  );
  const review = page.getByRole("region", {
    name: t("letterSoup.leftInPot", { n: left }),
  });

  await expect(review).toBeVisible();
  const { gameOver: phrase = "" } = (await loadPack(PACK)).feedback;

  expect(phrase).not.toBe("");
  await expect(gameOver(page)).toContainText(phrase);

  // The words left have no tick, which read as a success (#1326); the ones found, folded away, each have theirs.
  const leftRows = review.locator("> ol > li");
  const foundRows = review.locator("details li");

  await expect(leftRows).toHaveCount(left);
  await expect(leftRows.locator("svg")).toHaveCount(0);
  await review.getByText(t("letterSoup.found", { n: first.length })).click();
  await expect(foundRows).toHaveCount(first.length);
  await expect(foundRows.locator("svg")).toHaveCount(first.length);

  // START again: a new run, with another pot.
  await gameOver(page).getByRole("button", { name: en.start }).click();
  await expect(gameOver(page)).toBeHidden();
  await fastForwardTo(page, cells.first());
  expect(await cells.allInnerTexts()).not.toEqual(firstPot);
});

test("EASY deals a smaller pot and shows each word beside its clue", async ({
  page,
}) => {
  const { side, words } = LETTER_SOUP.pots.easy;
  const difficulty = chip(page, en.difficulty.label);

  await openSoup(page);
  // NORMAL, HARD, then round to EASY.
  await difficulty.click();
  await difficulty.click();
  await expect(difficulty).toHaveAccessibleName(/EASY/);
  await page.getByRole("button", { name: en.start }).click();

  await fastForwardTo(page, letters(page, side).first());
  await expect(letters(page, side)).toHaveCount(side * side);
  await expect(clues(page)).toHaveCount(words);

  for (const [i, { word }] of (await hiddenWords(page, "easy")).entries()) {
    await expect(clues(page).nth(i)).toContainText(word);
  }
});

// Safari made the letters taller than the pot, which cut off its last row (#1372).
for (const difficulty of ["easy", "normal", "hard"] as const) {
  test(`the pot's last row of letters shows whole at ${en.difficulty.names[difficulty]}`, async ({
    page,
  }) => {
    const { side } = LETTER_SOUP.pots[difficulty];
    const cells = letters(page, side);

    await openSoup(page);
    await setChip(page, en.difficulty.label, en.difficulty.names[difficulty]);
    await page.getByRole("button", { name: en.start }).click();
    await fastForwardTo(page, cells.first());
    await expect(cells).toHaveCount(side * side);

    // The part of a letter that the pot cuts off counts as out of view.
    await expect(cells.last()).toBeInViewport({ ratio: 1 });
  });
}

/**
 * Where the clues are: each one's top and height and its meaning's place and
 * size, measured from the list's own corner, and the list's from the
 * board's, which jolts at TIME UP. The list is hidden from readers until a
 * bowl is dealt, so it is found by its element.
 */
const clueLayout = (page: Page) =>
  page
    .getByRole("main")
    .locator("ol")
    .evaluate((list) => {
      const box = list.getBoundingClientRect();
      const board = list.closest("main > div")?.getBoundingClientRect();
      const px = Math.round;
      const landscape = matchMedia(
        "(width >= 600px) and (orientation: landscape)",
      ).matches;

      return {
        list: [
          px(box.left - (board?.left ?? 0)),
          px(box.top - (board?.top ?? 0)),
          px(box.width),
          px(box.height),
        ],
        rows: [...list.children].map((row) => {
          const { top, height } = row.getBoundingClientRect();

          return { top: px(top - box.top), height };
        }),
        meanings: [...list.children].map((row) => {
          const meaning = row.querySelector("[lang]");
          const text = meaning?.querySelector("span");

          if (!meaning || !text) {
            return null;
          }

          const at = meaning.getBoundingClientRect();

          // An element without a box would be "in place" wherever it went.
          if (at.width === 0) {
            throw new Error("A meaning has no box to measure.");
          }

          return [
            px(at.left - box.left),
            // Beside its word in a landscape box a meaning may take a second line, which moves its top.
            landscape ? null : px(at.top - box.top),
            getComputedStyle(text).fontSize,
          ];
        }),
      };
    });

/**
 * Waits for the board's jolt at TIME UP to end. Safari moves a running
 * animation on between two reads of one measurement, so the clues measured
 * during the jolt could look 16px off their list (#1439).
 */
const joltEnded = (page: Page) =>
  animationsEnded(
    page.locator("main > div").filter({ has: page.locator("ol") }),
  );

// The answers under the pot are an order slip on a phone (#1377); a desktop's boxes keep the same rules.
for (const difficulty of ["easy", "normal", "hard"] as const) {
  test(`the answers are equal rows at ${en.difficulty.names[difficulty]}, and nothing moves on START, a found word or TIME UP`, async ({
    page,
  }) => {
    const { side, words, timeMs } = LETTER_SOUP.pots[difficulty];
    const cells = letters(page, side);

    await openSoup(page);
    await setChip(page, en.difficulty.label, en.difficulty.names[difficulty]);

    await page.evaluate(() => document.fonts.ready);

    const ready = await clueLayout(page);

    expect(ready.rows).toHaveLength(words);

    await page.getByRole("button", { name: en.start }).click();
    await fastForwardTo(page, cells.first());
    await page.evaluate(() => document.fonts.ready);

    const dealt = await clueLayout(page);
    const heights = dealt.rows.map(({ height }) => height);

    expect(dealt.list).toEqual(ready.list);
    expect(dealt.rows).toEqual(ready.rows);
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(1);

    const [{ cells: word, word: shown }] = await hiddenWords(page, difficulty);

    await cells.nth(word[0]).click();
    await cells.nth(word[word.length - 1]).click();
    await expect(found(page)).toHaveCount(1);
    await expect(clues(page).first()).toContainText(shown);
    expect(await clueLayout(page)).toEqual(dealt);

    await page.clock.fastForward(timeMs + 200);
    await expect(
      clues(page).getByText(en.letterSoup.clueLeft, { exact: true }),
    ).toHaveCount(words - 1);
    await joltEnded(page);
    expect(await clueLayout(page)).toEqual(dealt);
  });
}
