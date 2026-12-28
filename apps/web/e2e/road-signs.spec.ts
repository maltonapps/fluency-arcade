import { ROAD_SIGNS_ID, RULES } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { withoutClarifier } from "@fluency-arcade/core/lib/matching";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { bestScore, duel, roundResult } from "@fluency-arcade/server/schema";
import { expect, type Page } from "@playwright/test";
import { desc, eq } from "drizzle-orm";

import { setChip } from "./fixtures/chips";
import { fastForwardTo, gameOver, hearts, runOutFuse } from "./fixtures/duel";
import { PACK, test } from "./fixtures/guest";
import { right, seedHistory, WORDS } from "./fixtures/history";
import { expectHydrated } from "./fixtures/hydration";
import { answers, liveAnswer, nextSign } from "./fixtures/roadSigns";
import { test as signedIn, testDb } from "./fixtures/signedIn";

/**
 * Road signs (#1318): a word rides past on a sign, then its meaning is
 * picked from four. The tests read the sign as it passes and find its
 * meanings in the pack, so they know the right answer. Played by the
 * keyboard on a desktop and by taps on a phone, the clock run forward.
 */

/** The ready screen at `difficulty`, then START. */
async function startRun(
  page: Page,
  difficulty: keyof typeof en.difficulty.names = "normal",
) {
  await page.goto("/arcade/road-signs");
  await expectHydrated(page.getByRole("button", { name: en.start }));
  await setChip(page, en.difficulty.label, en.difficulty.names[difficulty]);
  await page.getByRole("button", { name: en.start }).click();

  return loadPack(PACK);
}

/** Picks the answer at `index`: its number key, or a finger. */
async function pick(page: Page, isMobile: boolean, index: number) {
  await (isMobile
    ? answers(page).nth(index).click()
    : page.keyboard.press(String(index + 1)));
}

test("a sign answered right, one answered wrong, then game over with the words to review", async ({
  page,
  isMobile,
}) => {
  const pack = await startRun(page);
  const full = RULES.startHearts;

  // The four answers are in place from the start, blank and not to be picked while the sign is up.
  await expect(answers(page)).toHaveCount(4);
  await expect(liveAnswer(page)).toHaveCount(0);

  const won = await nextSign(page, pack);

  await pick(page, isMobile, won.right);
  await expect(page.getByRole("img", { name: `${en.score} 10` })).toBeVisible();
  await expect(hearts(page, full)).toBeVisible();

  const lost = await nextSign(page, pack);

  await pick(page, isMobile, lost.wrong);
  await expect(hearts(page, full - 1)).toBeVisible();

  // The answer time runs out on the rest.
  await runOutFuse(page, full - 2);
  await runOutFuse(page, full - 3);
  await fastForwardTo(page, gameOver(page));

  await expect(
    gameOver(page).getByRole("button", { name: en.start }),
  ).toBeFocused();
  await expect(page.getByRole("heading", { name: en.toReview })).toBeVisible();
  // The first miss's row, not Stik's tip, which can have the word in it too (#1431).
  const row = page
    .getByRole("region", { name: en.toReview })
    .getByRole("listitem")
    .nth(0);

  await expect(row).toBeVisible();
  await expect(row).toContainText(lost.word);
  // The wrong pick is struck, and the fastest sign answered is named.
  await expect(row.locator("s")).toHaveText(lost.options[lost.wrong]);
  await expect(gameOver(page).getByText(/FASTEST SIGN/)).toBeVisible();
});

test("HARD: two signs pass, answered in order, and a round costs one heart at most", async ({
  page,
}) => {
  await startRun(page, "hard");
  const full = RULES.startHearts;
  const tag = (name: string) => page.getByText(name, { exact: true });

  await fastForwardTo(page, liveAnswer(page));
  await expect(tag(en.roadSigns.first)).toBeVisible();

  // Both left to run out: the round's second miss is spared.
  await fastForwardTo(page, hearts(page, full - 1));
  await fastForwardTo(page, tag(en.roadSigns.second));
  await fastForwardTo(page, tag(en.roadSigns.first));
  await expect(hearts(page, full - 1)).toBeVisible();
});

test("on a 320px phone the answers sit two by two, one height blank and filled", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const pack = await startRun(page);
  const boxes = () =>
    answers(page).evaluateAll((all) =>
      all.map((b) => {
        const { x, y, width, height } = b.getBoundingClientRect();

        return { x, y, width, height };
      }),
    );
  const blank = await boxes();

  expect(blank[0].y).toBe(blank[1].y);
  expect(blank[2].y).toBeGreaterThan(blank[0].y);
  expect(blank[0].height).toBeGreaterThanOrEqual(44);
  expect(blank[0].height).toBeLessThanOrEqual(48);

  await nextSign(page, pack);
  expect(await boxes()).toEqual(blank);
  // Nothing on the screen scrolls.
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollHeight <=
        document.documentElement.clientHeight,
    ),
  ).toBe(true);
});

signedIn(
  "an account's signs are its Wordbook words first, and it keeps the run as one Word Strike duel answered by PICK and its best under Road signs",
  async ({ page, signedIn: player, isMobile }) => {
    // Tier 3, which a guest is never dealt.
    const book = WORDS.filter((w) => w.tier === 3).slice(0, 40);
    const targets = new Set(book.map((w) => withoutClarifier(w.target)));
    const common = new Set(
      WORDS.filter((w) => w.tier === 1).map((w) => withoutClarifier(w.target)),
    );

    await seedHistory(player.id, [{ daysAgo: 1, rounds: book.map(right) }]);

    // The run's words are taken at GO, so START waits for the Wordbook.
    const wordbook = page.waitForResponse(/\/api\/packs\/[^/]+\/wordbook/);
    const pack = await loadPack(PACK);

    await page.goto("/arcade/road-signs");
    await wordbook;
    await expectHydrated(page.getByRole("button", { name: en.start }));
    await page.getByRole("button", { name: en.start }).click();

    /** What each round should be kept as, in order. */
    const kept: { outcome: string; given: string | null }[] = [];
    let fromBook = 0;

    // 30 of a deal's 40 are Wordbook words, so six signs all new is under one in 4,000.
    for (let n = 0; n < 6; n++) {
      const sign = await nextSign(page, pack);

      expect(targets.has(sign.word) || common.has(sign.word)).toBe(true);
      fromBook += targets.has(sign.word) ? 1 : 0;
      await pick(page, isMobile, sign.right);
      kept.push({ outcome: "correct", given: sign.options[sign.right] });
    }

    expect(fromBook).toBeGreaterThan(0);

    const lost = await nextSign(page, pack);

    await pick(page, isMobile, lost.wrong);
    kept.push({ outcome: "wrong", given: lost.options[lost.wrong] });

    for (let left = RULES.startHearts - 2; left >= 0; left--) {
      await runOutFuse(page, left);
      kept.push({ outcome: "timeout", given: null });
    }

    await fastForwardTo(page, gameOver(page));

    // One duel for the run, as Word Strike answered by PICK, the meaning asked for.
    await expect
      .poll(async () => {
        const duels = await testDb
          .select()
          .from(duel)
          .where(eq(duel.userId, player.id))
          .orderBy(desc(duel.endedAt));

        return duels[0];
      })
      .toMatchObject({
        packId: PACK,
        minigameId: "word-strike",
        answerBy: "pick",
        rounds: kept.length,
      });

    const rounds = (
      await testDb
        .select()
        .from(roundResult)
        .where(eq(roundResult.userId, player.id))
        .orderBy(desc(roundResult.at))
        .limit(kept.length)
    ).reverse();

    expect(rounds.map(({ outcome, given }) => ({ outcome, given }))).toEqual(
      kept,
    );
    expect(rounds.every((r) => r.promptKind === "toBase")).toBe(true);
    // A timeout has no answer time; every answer has one, counted from when the answers filled.
    expect(rounds.map((r) => r.answerMs === null)).toEqual(
      kept.map((k) => k.given === null),
    );

    // The best is kept under Road signs' own id, not Word Strike's. It is sent after the duel.
    const bests = () =>
      testDb.select().from(bestScore).where(eq(bestScore.userId, player.id));

    await expect
      .poll(bests)
      .toMatchObject([{ packId: PACK, minigameId: ROAD_SIGNS_ID }]);
    expect((await bests())[0].score).toBeGreaterThan(0);
  },
);
