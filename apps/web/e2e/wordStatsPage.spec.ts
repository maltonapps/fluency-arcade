import { en } from "@fluency-arcade/core/i18n/en";
import meta from "@fluency-arcade/core/packs/es-en/meta.json";
import { expect, type Page } from "@playwright/test";

import { isTeal } from "./fixtures/colour";
import { right, seedHistory, WORDS, wrong } from "./fixtures/history";
import { test } from "./fixtures/premium";
import { t } from "./fixtures/text";
import { openRow } from "./fixtures/wordbook";

/**
 * A word stats page (#647), on one word's seeded history in two games:
 * MORE › on its opened Wordbook row opens it, the time range and compare
 * chips are links kept in the URL, and a game with no answers in the range
 * keeps its row.
 */

const WORD = WORDS[30];
const WORD_STRIKE = t("wordbook.gameWay", {
  game: en.modes["word-strike"],
  direction: t("wordbook.toLanguage", { language: meta.target.name }),
});
const MATCHING = en.modes["matching-pairs"];

test.beforeEach(async ({ signedIn }) => {
  const timed = (ms: number) => ({ ...right(WORD), answerMs: ms });

  await seedHistory(signedIn.id, [
    {
      daysAgo: 10,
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

/** A BY GAME row of the page, by its game's name. */
const gameRow = (page: Page, name: string) =>
  page.getByRole("listitem").filter({ hasText: name }).last();

/** The TYPICAL SPEED chart: the first chart on the page. */
const speedChart = (page: Page) => page.getByRole("img").first();

test("MORE on an opened Wordbook row opens the word's stats over 30 days", async ({
  page,
}) => {
  await page.goto("/wordbook");

  await openRow(page, WORD.target);
  await page.getByRole("link", { name: en.wordStats.moreAria }).click();

  await expect(page).toHaveURL(/\/wordbook\/words\/[^?]+$/);
  await expect(page.getByRole("heading", { name: WORD.target })).toBeVisible();
  await expect(
    page.getByText(t("wordStats.score", { right: 9, total: 13 })),
  ).toBeVisible();
  // The newest seeded answer is a day back, so LAST SEEN names its date
  // ("19 DEC"). One word after the number: the Wordbook row MORE was pressed
  // in can still be on the page, and near midnight it reads "2 DAYS AGO".
  await expect(
    page.getByText(
      new RegExp(`^${t("wordStats.lastSeen", { day: "" })}\\d+ \\S+$`),
    ),
  ).toBeVisible();
  await expect(gameRow(page, WORD_STRIKE)).toContainText(
    t("wordbook.card.gameCountWeak", { right: 6, total: 10 }),
  );
  // Typical speed: the middle of three 3.0s and three 2.0s answers.
  await expect(gameRow(page, WORD_STRIKE)).toContainText("2.5s");
  await expect(gameRow(page, MATCHING)).toContainText("4.0s");
});

test("7 DAYS keeps a game with no answers in it, empty", async ({ page }) => {
  await page.goto("/wordbook");
  await openRow(page, WORD.target);
  await page.getByRole("link", { name: en.wordStats.moreAria }).click();
  await page.getByRole("link", { name: en.wordStats.ranges["7d"] }).click();

  await expect(page).toHaveURL(/\?range=7d$/);
  await expect(gameRow(page, MATCHING)).toContainText(
    t("wordbook.card.gameCount", { right: 0, total: 0 }),
  );
  await expect(gameRow(page, MATCHING)).toContainText(en.wordbook.none);
});

test("a compare chip takes its game off the chart, and the last one stays on", async ({
  page,
}) => {
  await page.goto("/wordbook");
  await openRow(page, WORD.target);
  await page.getByRole("link", { name: en.wordStats.moreAria }).click();
  await expect(speedChart(page)).toHaveAccessibleName(
    new RegExp(`^${WORD_STRIKE}.*\\. ${MATCHING}`),
  );

  await page.getByRole("link", { name: MATCHING }).click();

  await expect(page).toHaveURL(/\?games=word-strike\.toTarget$/);
  await expect(speedChart(page)).not.toHaveAccessibleName(new RegExp(MATCHING));

  await page.reload();

  await expect(speedChart(page)).not.toHaveAccessibleName(new RegExp(MATCHING));
  // Word Strike is the only game on: its chip is no link.
  await expect(page.getByRole("link", { name: WORD_STRIKE })).toHaveCount(0);
  await expect(
    page.getByRole("list", { name: en.wordStats.gamesLabel }),
  ).toContainText(WORD_STRIKE);
});

test("a word played in one game shows its one chip, on and fixed", async ({
  page,
  signedIn,
}) => {
  await seedHistory(signedIn.id, [{ daysAgo: 1, rounds: [right(WORDS[32])] }]);

  await page.goto(`/wordbook/words/${encodeURIComponent(WORDS[32].id)}`);

  const chips = page.getByRole("list", { name: en.wordStats.gamesLabel });

  await expect(chips.getByRole("listitem")).toHaveCount(1);
  await expect(chips).toContainText(WORD_STRIKE);
  await expect(page.getByRole("link", { name: WORD_STRIKE })).toHaveCount(0);
});

test("a word never answered, or only typed in Typing race, is not found", async ({
  page,
  signedIn,
}) => {
  await page.goto(`/wordbook/words/${encodeURIComponent(WORDS[31].id)}`);

  await expect(page.getByText(en.notFound.body)).toBeVisible();

  // Typing race copies a shown word: the Wordbook leaves it out, so has no stats page for it.
  await seedHistory(signedIn.id, [
    {
      daysAgo: 1,
      minigameId: "typing-race",
      rounds: [{ ...right(WORDS[34]), promptKind: "typing" }],
    },
  ]);
  await page.goto(`/wordbook/words/${encodeURIComponent(WORDS[34].id)}`);

  await expect(page.getByText(en.notFound.body)).toBeVisible();
});

test("BACK returns to the Wordbook list MORE was pressed in", async ({
  page,
}) => {
  // Written as the Wordbook writes its own URL.
  const search = `/wordbook?${new URLSearchParams({ q: WORD.target }).toString()}`;

  await page.goto(search);
  await openRow(page, WORD.target);
  await page.getByRole("link", { name: en.wordStats.moreAria }).click();
  // The range keeps the list too.
  await page.getByRole("link", { name: en.wordStats.ranges["7d"] }).click();
  await expect(page).toHaveURL(/\?range=7d&list=/);
  // The picked range is teal, as every picked switch is (#1347).
  await expect
    .poll(() =>
      isTeal(page.getByRole("link", { name: en.wordStats.ranges["7d"] })),
    )
    .toBe(true);

  // The way back reads BACK, as on every page (#1347).
  const back = page.getByRole("link", { name: en.wordStats.backAria });

  await expect(back).toContainText(en.nav.back);
  await back.click();

  await expect(page).toHaveURL(search);
});
