import { en } from "@fluency-arcade/core/i18n/en";
import meta from "@fluency-arcade/core/packs/es-en/meta.json";
import { expect, type Page } from "@playwright/test";

import { right, seedHistory, WORDS, wrong } from "./fixtures/history";
import { expectHydrated } from "./fixtures/hydration";
import { test } from "./fixtures/premium";
import { escapeRegExp, t } from "./fixtures/text";
import { laneChart, wordRow } from "./fixtures/wordbook";

/**
 * An opened Wordbook row's word card, on one word's seeded history in two
 * games: its four facts, and one BY GAME row per game with its count, speed
 * lanes chart over ALL TIME and typical speed, Word Strike tripping the
 * player up.
 */

const WORD = WORDS[30];
const WORD_STRIKE = t("wordbook.gameWay", {
  game: en.modes["word-strike"],
  direction: t("wordbook.toLanguage", { language: meta.target.name }),
});

test.beforeEach(async ({ signedIn }) => {
  const timed = (ms: number) => ({ ...right(WORD), answerMs: ms });

  await seedHistory(signedIn.id, [
    {
      daysAgo: 3,
      minigameId: "matching-pairs",
      rounds: Array.from({ length: 3 }, () => ({
        ...timed(4000),
        promptKind: "matchToTarget" as const,
      })),
    },
    { daysAgo: 2, rounds: [timed(3000), timed(3000), timed(3000)] },
    {
      daysAgo: 1,
      rounds: [
        ...Array.from({ length: 4 }, () => wrong(WORD)),
        timed(2000),
        timed(2000),
        timed(2000),
      ],
    },
  ]);
});

/** A BY GAME chart's name: its game, any first day, its one point and its misses. */
const chartName = (
  game: string,
  time: string,
  lane: keyof typeof en.wordStats.lanes,
  missed = 0,
) => {
  const point = t("wordStats.point", { time, lane: en.wordStats.lanes[lane] });
  const misses =
    missed > 0 ? t("wordStats.chartMissed", { label: "", n: missed }) : "";

  return new RegExp(
    `^${escapeRegExp(game)}, .*: ${escapeRegExp(point + misses)}$`,
  );
};

/** The opened row's BY GAME row for a game: the last list item naming it, inside the word's own row. */
const gameRow = (page: Page, name: string) =>
  page.getByRole("listitem").filter({ hasText: name }).last();

async function openWord(page: Page) {
  const row = wordRow(page, WORD.target);

  await expectHydrated(row);
  await row.click();
  await expect(row).toHaveAttribute("aria-expanded", "true");
}

test("an opened word shows its facts and a row per game, the weak one tripping you up", async ({
  page,
}) => {
  await page.goto("/wordbook");
  await openWord(page);

  await expect(page.getByText(en.wordbook.card.howWell)).toBeVisible();
  await expect(page.getByText(en.wordbook.card.chance)).toBeVisible();
  await expect(
    page.getByRole("definition").filter({
      hasText: t("wordbook.card.rightOf", { total: 13 }),
    }),
  ).toContainText("9");

  const wordStrike = gameRow(page, WORD_STRIKE);

  await expect(wordStrike).toContainText(
    t("wordbook.card.gameCountWeak", { right: 6, total: 10 }),
  );
  // Typical speed: the middle of three 3.0s and three 2.0s answers.
  await expect(wordStrike).toContainText("2.5s");
  // Every answer falls in ALL TIME's one week: one point, and its misses.
  await expect(
    laneChart(page, chartName(WORD_STRIKE, "2.5s", "ok", 4)),
  ).toBeVisible();

  const matching = gameRow(page, en.modes["matching-pairs"]);

  await expect(matching).toContainText(
    t("wordbook.card.gameCount", { right: 3, total: 3 }),
  );
  await expect(matching).toContainText("4.0s");
  await expect(
    laneChart(page, chartName(en.modes["matching-pairs"], "4.0s", "slow")),
  ).toBeVisible();
});
