import { RED_PEN_ID, RULES } from "@fluency-arcade/core/config/game";
import {
  ALL_GOOD,
  chalked,
  redPenGaps,
  startRedPenDraw,
} from "@fluency-arcade/core/features/red-pen/redPenRounds";
import { en } from "@fluency-arcade/core/i18n/en";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { GAP_MARKER, type GapPrompt } from "@fluency-arcade/core/packs/types";
import { bestScore, duel, roundResult } from "@fluency-arcade/server/schema";
import { expect, type Locator, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";

import { setChip } from "./fixtures/chips";
import {
  band,
  fastForwardTo,
  gameOver,
  hearts,
  runOutFuse,
} from "./fixtures/duel";
import { PACK, test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import {
  allGood,
  hitBand,
  liveTile,
  onBoard,
  ownText,
  tiles,
} from "./fixtures/redPen";
import { test as signedIn, testDb } from "./fixtures/signedIn";

/**
 * Red pen (#1308): a sentence on the chalkboard, one word of it wrong or
 * none. The tests read the tiles and the note, find the sentence in the
 * pack, and so know which tile is wrong. Played as a guest, by the keyboard
 * on a desktop and by taps on a phone.
 */

/** HARD's three options for the fix. */
const fixes = (page: Page) =>
  page.getByRole("group", { name: en.redPen.fixAria }).getByRole("button");

/** Presses `key` on a desktop; taps `control` on a phone, which has no keys. */
async function press(
  page: Page,
  isMobile: boolean,
  key: string,
  control: Locator,
) {
  await (isMobile ? control.click() : page.keyboard.press(key));
}

/** Taps the tile at `index`: its number key, or a finger. */
const tapTile = (page: Page, isMobile: boolean, index: number) =>
  press(page, isMobile, String(index + 1), tiles(page).nth(index));

/** The ready screen at `difficulty`, then START and the countdown, up to the first sentence. */
async function startRun(
  page: Page,
  difficulty: keyof typeof en.difficulty.names = "normal",
) {
  await page.goto("/arcade/red-pen");
  await expectHydrated(page.getByRole("button", { name: en.start }));
  await setChip(page, en.difficulty.label, en.difficulty.names[difficulty]);
  await page.getByRole("button", { name: en.start }).click();
  await fastForwardTo(page, liveTile(page));

  return redPenGaps(await loadPack(PACK));
}

/** After an outcome's band (a right answer's is STAGE when it clears the stage), on to the next sentence. */
async function nextSentence(page: Page, outcome: "hit" | "miss") {
  await expect(
    outcome === "hit" ? hitBand(page) : band(page, en.wrong),
  ).toBeVisible();
  await fastForwardTo(page, liveTile(page));
}

/** The sentence on the board answered right: its wrong word tapped, or ALL GOOD on a right one. */
async function answerRight(
  page: Page,
  isMobile: boolean,
  wrong: number | null,
) {
  await (wrong === null
    ? press(page, isMobile, "0", allGood(page))
    : tapTile(page, isMobile, wrong));
}

/** A gap's sentence with its answer in it. */
const rightSentence = (gap: GapPrompt) =>
  gap.sentence.replace(GAP_MARKER, gap.answer);

/** The sentence on the board missed: ALL GOOD on a wrong one, or a tap on a right one. */
async function answerWrong(
  page: Page,
  isMobile: boolean,
  wrong: number | null,
) {
  await (wrong === null
    ? tapTile(page, isMobile, 0)
    : press(page, isMobile, "0", allGood(page)));
}

/** The missed sentence at `place` in TO REVIEW, which lists the misses in order; Stik's tip can quote one, so only its row is read (#1431). The row has the right sentence, the word that was wrong marked in it, and no mark in a sentence that was all good (#1326). */
async function expectReviewed(
  page: Page,
  place: number,
  { gap, wrong }: Awaited<ReturnType<typeof onBoard>>,
) {
  const sentence = page
    .getByRole("region", { name: en.toReview })
    .getByRole("listitem")
    .nth(place)
    .getByText(rightSentence(gap));

  await expect(sentence).toBeVisible();

  if (wrong === null) {
    await expect(sentence.locator("span")).toHaveCount(0);
  } else {
    await expect(sentence.locator("span")).toHaveText(
      chalked(gap, gap.answer).tiles[wrong],
    );
  }
}

test("a round of each kind, then game over with the sentences to review", async ({
  page,
  isMobile,
}) => {
  const gaps = await startRun(page);
  const full = RULES.startHearts;
  const seen = { spotted: false, passed: false };

  // Focus starts on the sentence's first tile, so Tab and the arrow keys go from there.
  await expect(tiles(page).first()).toBeFocused();

  // Right answers first: the wrong word tapped, and a right sentence passed with ALL GOOD. One sentence in four is right.
  for (let i = 0; i < 12 && !(seen.spotted && seen.passed); i++) {
    const { wrong } = await onBoard(page, gaps);

    await answerRight(page, isMobile, wrong);

    if (wrong === null) {
      await expect(page.getByText(en.redPen.nothingWrong)).toBeAttached();
      seen.passed = true;
    } else {
      // The ring's right form, over the tile.
      await expect(
        tiles(page).nth(wrong).getByText(en.redPen.shouldBe),
      ).toBeAttached();
      seen.spotted = true;
    }

    await nextSentence(page, "hit");
    await expect(hearts(page, full)).toBeVisible();
  }

  expect(seen).toEqual({ spotted: true, passed: true });

  // A wrong tap: a tile that isn't the mistake, or any tile of a right sentence.
  const first = await onBoard(page, gaps);
  const miss = first.wrong === 0 ? 1 : 0;

  await tapTile(page, isMobile, miss);
  await expect(
    tiles(page).nth(miss).getByText(en.redPen.youTapped),
  ).toBeAttached();
  await expect(hearts(page, full - 1)).toBeVisible();
  await nextSentence(page, "miss");

  // The time runs out.
  await runOutFuse(page, full - 2);
  await fastForwardTo(page, liveTile(page));

  // The last heart goes on the other kind of sentence than the first miss, so TO REVIEW lists one of each: right answers until it is up.
  let last = await onBoard(page, gaps);

  for (
    let i = 0;
    i < 12 && (last.wrong === null) === (first.wrong === null);
    i++
  ) {
    await answerRight(page, isMobile, last.wrong);
    await nextSentence(page, "hit");
    last = await onBoard(page, gaps);
  }

  expect(last.wrong === null).not.toBe(first.wrong === null);

  await answerWrong(page, isMobile, last.wrong);
  await fastForwardTo(page, gameOver(page));

  // Game over: START has the focus, and each miss is listed with its right sentence, the corrected word marked.
  await expect(
    gameOver(page).getByRole("button", { name: en.start }),
  ).toBeFocused();
  await expect(page.getByRole("heading", { name: en.toReview })).toBeVisible();
  await expectReviewed(page, 0, first);
  await expectReviewed(page, 2, last);
});

test("a missed sentence that Stik's tip quotes is in TO REVIEW too (#1431)", async ({
  page,
  isMobile,
}) => {
  const pack = await loadPack(PACK);
  // Its word's note quotes it: "Feminine despite el: tengo mucha hambre."
  const quoted = "gap.very-hungry";

  /** The first ten sentences a guest is dealt when Math.random always gives `pick`. The global one is swapped, as in the page: part of the draw takes no `random`. */
  const dealtWith = (pick: number) => {
    const real = Math.random;

    Math.random = () => pick;

    try {
      const draw = startRedPenDraw(pack, "normal", { book: null, level: 1 });

      return Array.from({ length: 10 }, () => draw.next().promptId);
    } finally {
      Math.random = real;
    }
  };

  // The first two sentences time out, so the quoted one comes after them.
  const random = Array.from({ length: 1000 }, (_, i) => i / 1000).find(
    (pick) => dealtWith(pick).indexOf(quoted) >= 2,
  );

  expect(random, `no pick deals ${quoted} third to tenth`).toBeDefined();
  await page.addInitScript((pick) => {
    Math.random = () => pick;
  }, random ?? 0);

  const gaps = await startRun(page);

  // Two sentences time out, so the quoted one takes the last heart: a guest's tip is about the last miss.
  for (let left = RULES.startHearts - 1; left > 0; left--) {
    await runOutFuse(page, left);
    await fastForwardTo(page, liveTile(page));
  }

  let last = await onBoard(page, gaps);

  // Right answers until the quoted sentence is up.
  for (let i = 0; i < 7 && last.gap.id !== quoted; i++) {
    await answerRight(page, isMobile, last.wrong);
    await nextSentence(page, "hit");
    last = await onBoard(page, gaps);
  }

  expect(last.gap.id).toBe(quoted);
  await answerWrong(page, isMobile, last.wrong);
  await fastForwardTo(page, gameOver(page));

  // Stik's tip is up, with the sentence in it.
  await fastForwardTo(
    page,
    gameOver(page)
      .getByRole("status")
      .filter({ hasText: rightSentence(last.gap) }),
  );
  await expectReviewed(page, 2, last);
});

test("HARD: the wrong word spotted, its fix is picked from the gap's three options", async ({
  page,
  isMobile,
}) => {
  const gaps = await startRun(page, "hard");
  const full = RULES.startHearts;

  /** Plays right sentences away until a wrong one is up, taps its wrong word, and returns its gap and the option chalked in it, with the fix step showing. */
  async function spotNext() {
    for (let i = 0; i < 4; i++) {
      const { gap, wrong, filling } = await onBoard(page, gaps);

      if (wrong !== null) {
        await tapTile(page, isMobile, wrong);
        // The three options take ALL GOOD's place; no band yet.
        await expect(fixes(page)).toHaveCount(3);
        await expect(allGood(page)).toHaveCount(0);

        return { gap, filling };
      }

      await press(page, isMobile, "0", allGood(page));
      await nextSentence(page, "hit");
    }

    throw new Error("Four sentences in a row were right.");
  }

  /** Where the option reading `text` is in the row. */
  async function placeOf(text: string) {
    const options = (await fixes(page).allInnerTexts()).map(ownText);

    return options.indexOf(text);
  }

  /** Picks the option reading `text`: its number key, or a finger. */
  async function pick(text: string) {
    const at = await placeOf(text);

    await press(page, isMobile, String(at + 1), fixes(page).nth(at));
  }

  // The right fix: the round is won.
  const won = await spotNext();
  const ringed = await placeOf(won.filling);

  // The option ringed on the board is greyed and can't be picked, by its key either (#1326).
  await expect(fixes(page).nth(ringed)).toBeDisabled();
  await expect(fixes(page).nth(ringed === 0 ? 1 : 0)).toBeFocused();
  await page.keyboard.press(String(ringed + 1));
  await expect(fixes(page)).toHaveCount(3);
  await expect(hearts(page, full)).toBeVisible();

  await pick(won.gap.answer);
  await nextSentence(page, "hit");
  await expect(hearts(page, full)).toBeVisible();
  // ALL GOOD is back in its place.
  await expect(allGood(page)).toBeVisible();

  // A wrong fix, the option that is neither ringed nor right: a miss, though the word was spotted.
  const lost = await spotNext();

  await pick(
    lost.gap.options.find((o) => o !== lost.gap.answer && o !== lost.filling) ??
      "",
  );
  await expect(band(page, en.wrong)).toBeVisible();
  await expect(hearts(page, full - 1)).toBeVisible();
});

test("EASY: every sentence is wrong, and ALL GOOD stays greyed", async ({
  page,
  isMobile,
}) => {
  const gaps = await startRun(page, "easy");

  for (let i = 0; i < 4; i++) {
    const { wrong } = await onBoard(page, gaps);

    expect(wrong).not.toBeNull();
    await expect(allGood(page)).toHaveAttribute("aria-disabled", "true");
    // Pressing it does nothing: the sentence stays up, no heart breaks. A greyed button takes no real tap, so a phone gets the click itself.
    await (isMobile
      ? allGood(page).dispatchEvent("click")
      : page.keyboard.press("0"));
    await expect(liveTile(page)).toBeVisible();
    await expect(hearts(page, RULES.startHearts)).toBeVisible();

    await tapTile(page, isMobile, wrong ?? 0);
    // The third one clears the stage.
    await nextSentence(page, "hit");
  }
});

test("START at game over deals a new run with every heart back", async ({
  page,
}) => {
  await startRun(page);

  for (let left = RULES.startHearts - 1; left >= 0; left--) {
    await runOutFuse(page, left);
  }

  await expect(gameOver(page)).toBeVisible();
  await gameOver(page).getByRole("button", { name: en.start }).click();
  await expect(gameOver(page)).toBeHidden();
  await expect(hearts(page, RULES.startHearts)).toBeVisible();
  await fastForwardTo(page, liveTile(page));
});

signedIn(
  "an account keeps the run as one Gap Guard duel answered by PICK, each tap and ALL GOOD as given, and its best under Red pen",
  async ({ page, signedIn: player, isMobile }) => {
    const gaps = await startRun(page);
    /** What each round should be kept as, in order. */
    const kept: { outcome: string; given: string | null }[] = [];

    // One right answer: the wrong tile tapped, or ALL GOOD on a right sentence.
    const won = await onBoard(page, gaps);

    if (won.wrong === null) {
      await press(page, isMobile, "0", allGood(page));
      kept.push({ outcome: "correct", given: ALL_GOOD });
    } else {
      const text = ownText(await tiles(page).nth(won.wrong).innerText());

      await tapTile(page, isMobile, won.wrong);
      kept.push({ outcome: "correct", given: text });
    }

    await nextSentence(page, "hit");

    // A wrong tap: its tile's text is what was given.
    const tapped = await onBoard(page, gaps);
    const miss = tapped.wrong === 0 ? 1 : 0;
    const missText = ownText(await tiles(page).nth(miss).innerText());

    await tapTile(page, isMobile, miss);
    kept.push({ outcome: "wrong", given: missText });
    await nextSentence(page, "miss");

    // The time runs out: nothing given.
    await runOutFuse(page, RULES.startHearts - 2);
    kept.push({ outcome: "timeout", given: null });
    await fastForwardTo(page, liveTile(page));

    // The last heart: ALL GOOD on a wrong sentence, or a tap on a right one.
    const last = await onBoard(page, gaps);

    if (last.wrong === null) {
      const text = ownText(await tiles(page).first().innerText());

      await tapTile(page, isMobile, 0);
      kept.push({ outcome: "wrong", given: text });
    } else {
      await press(page, isMobile, "0", allGood(page));
      kept.push({ outcome: "wrong", given: ALL_GOOD });
    }

    await fastForwardTo(page, gameOver(page));

    // One duel for the run, as Gap Guard answered by PICK.
    await expect
      .poll(() => testDb.select().from(duel).where(eq(duel.userId, player.id)))
      .toMatchObject([
        {
          packId: PACK,
          minigameId: "gap-guard",
          answerBy: "pick",
          rounds: kept.length,
        },
      ]);

    const rounds = await testDb
      .select()
      .from(roundResult)
      .where(eq(roundResult.userId, player.id))
      .orderBy(roundResult.at);

    expect(rounds.map(({ outcome, given }) => ({ outcome, given }))).toEqual(
      kept,
    );
    expect(rounds.every((r) => r.promptKind === "gap")).toBe(true);
    // A timeout has no answer time; every answer has one.
    expect(rounds.map((r) => r.answerMs === null)).toEqual(
      kept.map((k) => k.given === null),
    );

    // The best is kept under Red pen's own id, not Gap Guard's. It is sent after the duel.
    const bests = () =>
      testDb.select().from(bestScore).where(eq(bestScore.userId, player.id));

    await expect
      .poll(bests)
      .toMatchObject([{ packId: PACK, minigameId: RED_PEN_ID }]);
    expect((await bests())[0].score).toBeGreaterThan(0);
  },
);
