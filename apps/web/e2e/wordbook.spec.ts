import { WORDBOOK } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Page } from "@playwright/test";

import { isTeal } from "./fixtures/colour";
import {
  GAP,
  PHRASES,
  right,
  seedHistory,
  WORDS,
  wrong,
  wrongGap,
} from "./fixtures/history";
import { test } from "./fixtures/signedIn";
import { escapeRegExp, t } from "./fixtures/text";
import {
  group,
  groupRows,
  laneChart,
  openWordbook,
  wordbookReady,
  wordRow,
} from "./fixtures/wordbook";

/**
 * The Wordbook on a test player's seeded word history: every item grouped
 * by its label, SHOW 20 MORE, the search and filters, WORDS / PHRASES, and
 * a word opened to why it has its label and its stats.
 */

/** Missed once each, a day ago: DUE, more than a group's first rows. */
const MISSED = WORDS.slice(1, 8);
/** Right four times today: LEARNING. */
const LEARNING = WORDS[20];
/** Right once today: NEW. */
const NEW = WORDS[21];
/** Right over two months, the last a day ago: SOLID. */
const SOLID = WORDS[22];
/** Phrases, listed under PHRASES: one missed a day ago (DUE), one right once today (NEW). */
const [MISSED_PHRASE, NEW_PHRASE] = PHRASES;
/** Every DUE item under WORDS: the missed words and the gap sentence's item. */
const DUE_COUNT = new Set([...MISSED.map((w) => w.id), GAP.tests]).size;

test.beforeEach(async ({ signedIn }) => {
  await seedHistory(signedIn.id, [
    ...[60, 55, 40].map((daysAgo) => ({ daysAgo, rounds: [right(SOLID)] })),
    {
      daysAgo: 1,
      rounds: [
        right(SOLID),
        ...MISSED.map((w) => wrong(w, "el perro")),
        wrong(MISSED_PHRASE),
      ],
    },
    { daysAgo: 1, minigameId: "gap-guard", rounds: [wrongGap()] },
    {
      daysAgo: 0,
      rounds: [
        ...Array.from({ length: 4 }, () => right(LEARNING)),
        right(NEW),
        right(NEW_PHRASE),
      ],
    },
  ]);
});

/**
 * A group's header names its label and its count: `n` of `total` while
 * filtered. Screen readers hear the count in words.
 */
const expectCount = async (
  page: Page,
  label: "due" | "learning" | "new" | "solid",
  n: number,
  total?: number,
) => {
  const name = en.wordbook.labels[label];
  const [shown, heard] =
    total === undefined
      ? [String(n), t("wordbook.groupCountAria", { n })]
      : [
          t("wordbook.filteredCount", { n, total }),
          t("wordbook.groupFilteredAria", { n, total }),
        ];
  const heading = group(page, label).getByRole("heading");

  await expect(heading).toContainText(`${name}${shown}`);
  await expect(heading.getByRole("button")).toHaveAccessibleName(
    new RegExp(`^${name} ${heard}\\b`),
  );
};

test("every item in its label's group, and SHOW MORE", async ({ page }) => {
  await openWordbook(page);
  await expectCount(page, "due", DUE_COUNT);
  await expectCount(page, "learning", 1);
  await expectCount(page, "new", 1);
  await expectCount(page, "solid", 1);
  await expect(groupRows(page, "due")).toHaveCount(WORDBOOK.groupFirst);
  await expect(groupRows(page, "learning")).toContainText([LEARNING.target]);
  await expect(groupRows(page, "new")).toContainText([NEW.target]);
  await expect(groupRows(page, "solid")).toContainText([SOLID.target]);

  await page
    .getByRole("link", {
      name: t("wordbook.showMore", { n: DUE_COUNT - WORDBOOK.groupFirst }),
    })
    .click();
  await expect(page).toHaveURL(
    `/wordbook?due=${String(WORDBOOK.groupFirst + WORDBOOK.groupMore)}`,
  );
  await expect(groupRows(page, "due")).toHaveCount(DUE_COUNT);
});

test("WORDS and PHRASES each list their own kind, kept in the URL", async ({
  page,
}) => {
  const kinds = page.getByRole("navigation", { name: en.wordbook.kindsLabel });
  const words = kinds.getByRole("link", { name: en.wordbook.kinds.words });
  const phrases = kinds.getByRole("link", { name: en.wordbook.kinds.phrases });
  const search = page.getByRole("searchbox", { name: en.wordbook.search });

  await openWordbook(page);
  await expect(words).toHaveAttribute("aria-current", "page");
  // DUE_COUNT leaves out the missed phrase.
  await expectCount(page, "due", DUE_COUNT);

  await phrases.click();
  await expect(page).toHaveURL("/wordbook?kind=phrases");
  await expect(phrases).toHaveAttribute("aria-current", "page");
  // The picked kind is teal, as every picked switch is (#1347).
  await expect.poll(() => isTeal(phrases)).toBe(true);
  await expectCount(page, "due", 1);
  await expectCount(page, "new", 1);
  await expect(group(page, "learning")).toBeHidden();
  await expect(group(page, "solid")).toBeHidden();
  await expect(groupRows(page, "due")).toContainText([MISSED_PHRASE.target]);
  await expect(groupRows(page, "new")).toContainText([NEW_PHRASE.target]);

  await search.fill(NEW_PHRASE.base[0]);
  await expectCount(page, "new", 1, 1);
  await expect(group(page, "due")).toBeHidden();

  await page.reload();
  await wordbookReady(page);
  await expect(phrases).toHaveAttribute("aria-current", "page");
  await expectCount(page, "new", 1, 1);

  await search.fill("");
  await words.click();
  await expect(page).toHaveURL("/wordbook");
  await expectCount(page, "due", DUE_COUNT);
  await expect(group(page, "solid")).toBeVisible();

  // PROGRESS still counts both kinds: LEARNING holds only words, so on PHRASES its count leads to WORDS.
  await openWordbook(page, "/wordbook?kind=phrases");
  await page
    .getByRole("link", {
      name: t("wordbook.progress.countAria", {
        n: 1,
        label: en.wordbook.labels.learning.toLowerCase(),
      }),
    })
    .click();
  await expect(page).toHaveURL("/wordbook#group-learning");
  await expect(group(page, "learning")).toBeInViewport();
});

test("PHRASES is disabled while a topic is set, the list on WORDS", async ({
  page,
}) => {
  const kinds = page.getByRole("navigation", { name: en.wordbook.kindsLabel });

  await openWordbook(page, "/wordbook?kind=phrases&topic=home");
  await expect(
    kinds.getByRole("link", { name: en.wordbook.kinds.words }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    kinds.getByRole("link", { name: en.wordbook.kinds.phrases }),
  ).toHaveAttribute("aria-disabled", "true");
});

test("search and filters count the matches in each group", async ({ page }) => {
  await openWordbook(page);
  await page
    .getByRole("searchbox", { name: en.wordbook.search })
    .fill(LEARNING.base[0]);
  await expectCount(page, "learning", 1, 1);
  await expect(group(page, "due")).toBeHidden();
  await expect(group(page, "solid")).toBeHidden();

  await page.getByRole("searchbox", { name: en.wordbook.search }).fill("");
  await page
    .getByRole("button", { name: new RegExp(`^${en.wordbook.filterButton}`) })
    .click();

  const dialog = page.getByRole("dialog", { name: en.wordbook.filterTitle });

  await dialog
    .getByRole("radiogroup", { name: en.wordbook.gameFilter })
    .getByRole("radio", { name: en.modes["gap-guard"].toUpperCase() })
    .check();
  await dialog.getByRole("button", { name: en.title.close }).click();
  await expectCount(page, "due", 1, DUE_COUNT);
  await expect(group(page, "learning")).toBeHidden();

  await page.getByRole("searchbox", { name: en.wordbook.search }).fill("zzzz");
  await expect(page.getByText(en.wordbook.noMatchesTitle)).toBeVisible();
  // No group on screen: PROGRESS's counts aren't links.
  await expect(
    page.getByRole("link", {
      name: t("wordbook.progress.countAria", { n: 1, label: "solid" }),
    }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: en.wordbook.clearFilters }).click();
  await expect(page).toHaveURL("/wordbook");
  await expectCount(page, "due", DUE_COUNT);
});

test("a word opened to its card: DUE, its facts and its game", async ({
  page,
}) => {
  // An old tab and page in the URL open the Wordbook all the same. Every
  // DUE row shows: the missed words tie, so any of them may sort past the
  // group's first rows.
  await openWordbook(page, "/wordbook?tab=best&page=2&order=most&due=25");

  const word = wordRow(page, MISSED[0].target);

  await word.click();
  await expect(word).toHaveAttribute("aria-expanded", "true");
  await expect(
    group(page, "due").getByText(en.wordbook.card.howWell),
  ).toBeVisible();
  // Its last answer was a miss, so it has no chance yet (#1396).
  await expect(group(page, "due").getByText(/^\d+%$/)).toHaveCount(0);
  await expect(
    group(page, "due").getByText(t("wordbook.card.rightOf", { total: 1 }), {
      exact: true,
    }),
  ).toBeVisible();
  // Its one answer was wrong: no right answers on its chart, one ✕.
  await expect(
    laneChart(
      page,
      new RegExp(
        `${escapeRegExp(t("wordStats.chartMissed", { label: "", n: 1 }))}$`,
      ),
    ),
  ).toBeVisible();
});

test("TOPIC keeps only its words, stays on reload and clears", async ({
  page,
}) => {
  const homeDue = MISSED.filter((w) =>
    ("topics" in w ? (w.topics ?? []) : []).includes("home"),
  ).length;

  await openWordbook(page);
  await page
    .getByRole("button", { name: new RegExp(`^${en.wordbook.filterButton}`) })
    .click();

  const dialog = page.getByRole("dialog", { name: en.wordbook.filterTitle });
  const topic = dialog.getByRole("combobox", { name: en.topics.label });

  await expect(topic).toHaveValue("all");
  await topic.selectOption({ label: en.topics.names.home });
  await dialog.getByRole("button", { name: en.title.close }).click();
  await expect(page).toHaveURL("/wordbook?topic=home");
  await expectCount(page, "due", homeDue, DUE_COUNT);
  await expect(group(page, "learning")).toBeHidden();
  await expect(
    page.getByRole("button", { name: t("wordbook.filterOn", { n: 1 }) }),
  ).toBeVisible();

  await page.reload();
  await expectCount(page, "due", homeDue, DUE_COUNT);

  await page
    .getByRole("button", { name: new RegExp(`^${en.wordbook.filterButton}`) })
    .click();
  await dialog.getByRole("link", { name: en.wordbook.clearFilters }).click();
  await expect(page).toHaveURL("/wordbook");
  await expectCount(page, "due", DUE_COUNT);
  await expectCount(page, "learning", 1);
});
