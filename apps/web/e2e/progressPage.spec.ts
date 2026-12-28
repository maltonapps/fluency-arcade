import { offeredGrammar } from "@fluency-arcade/core/game/minigames/shared/grammarGaps";
import { en } from "@fluency-arcade/core/i18n/en";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { TOPICS } from "@fluency-arcade/core/packs/topics";
import { WORD_TYPES } from "@fluency-arcade/core/packs/wordTypes";
import { expect, type Page } from "@playwright/test";

import { PACK } from "./fixtures/guest";
import { right, rightGap, seedHistory, WORDS, wrong } from "./fixtures/history";
import { expectHydrated } from "./fixtures/hydration";
import { test } from "./fixtures/premium";
import { escapeRegExp } from "./fixtures/text";
import { openWordbook } from "./fixtures/wordbook";

/**
 * The Progress page (#596, rings and lanes since #1091): ALL PROGRESS in
 * the Wordbook's PROGRESS opens it, its window switch lives in the URL, a
 * new account sees its first week and the ? button explains the figures.
 * Its breakdown (#605) opens on SKILL (#604) and switches by URL too, by
 * GRAMMAR among them (#1032), and a card opens to its own charts.
 */

const chart = (page: Page, name: string, per: string) =>
  page.getByRole("main").getByRole("img", {
    name: new RegExp(`^${escapeRegExp(name)}, ${escapeRegExp(per)}, from `),
  });

const windowLink = (page: Page, window: keyof typeof en.progressPage.windows) =>
  page
    .getByRole("navigation", { name: en.progressPage.windowLabel })
    .getByRole("link", { name: en.progressPage.windows[window] });

test("a new account sees its first week, with no lanes yet", async ({
  page,
}) => {
  await page.goto("/wordbook/progress");

  const lanes = page.getByRole("region", {
    name: en.progressPage.each["4w"],
  });

  // The head's line, before a first round, and each figure's chip.
  await expect(
    page.getByRole("main").getByText(en.progressPage.firstWeek, {
      exact: true,
    }),
  ).toHaveCount(5);
  await expect(lanes).toContainText(en.progressPage.breakdown.notPlayed);
  await expect(lanes.getByRole("img")).toHaveCount(0);
  await expect(
    page.getByRole("region", { name: en.progressPage.coverage.name }),
  ).toBeVisible();
});

test("the ? button explains every figure in a dialog, closed by CLOSE or Escape", async ({
  page,
}) => {
  await page.goto("/wordbook/progress");

  const help = page.getByRole("button", { name: en.progressPage.help.open });
  const dialog = page.getByRole("dialog", {
    name: en.progressPage.help.title,
  });

  await expectHydrated(help);
  await help.click();
  await expect(dialog).toContainText(en.progressPage.help.speed);
  await expect(dialog).toContainText(en.progressPage.breakdown.name);

  await dialog
    .getByRole("button", { name: en.progressPage.help.close, exact: true })
    .click();
  await expect(dialog).toHaveCount(0);
  await expect(help).toBeFocused();

  await help.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("ALL PROGRESS opens the Progress page, whose window switch is in the URL", async ({
  page,
  signedIn,
}) => {
  const words = WORDS.slice(0, 4);

  await seedHistory(
    signedIn.id,
    [60, 30, 10, 1].map((daysAgo) => ({
      daysAgo,
      rounds: [...words.map((w) => right(w)), wrong(WORDS[5])],
    })),
  );
  await openWordbook(page);

  const allProgress = page
    .getByRole("region", { name: en.wordbook.progress.title })
    .getByRole("link", { name: en.wordbook.progress.allProgress });

  await expectHydrated(allProgress);
  await allProgress.click();
  await expect(page).toHaveURL(/\/wordbook\/progress$/);
  await expect(
    chart(page, "Solid items", en.progressPage.per["4w"]),
  ).toBeVisible();
  await expect(windowLink(page, "4w")).toHaveAttribute("aria-current", "page");

  await windowLink(page, "3m").click();
  await expect(page).toHaveURL(/\?window=3m$/);
  await expect(
    chart(page, "Share of right answers", en.progressPage.per["3m"]),
  ).toBeVisible();
  await expect(windowLink(page, "3m")).toHaveAttribute("aria-current", "page");

  await windowLink(page, "all").click();
  await expect(page).toHaveURL(/\?window=all$/);
  await expect(
    chart(page, "Average answer time", en.progressPage.per.all),
  ).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\?window=3m$/);
});

const breakdown = (page: Page) =>
  page.getByRole("region", { name: en.progressPage.breakdown.name });

const byLink = (page: Page, by: keyof typeof en.progressPage.breakdown.by) =>
  breakdown(page)
    .getByRole("navigation", { name: en.progressPage.breakdown.switchLabel })
    .getByRole("link", { name: en.progressPage.breakdown.by[by] });

test("BREAKDOWN opens on SKILL, an old GAME link too, switches DIFFICULTY and PROMPT by URL, and a card opens to its charts", async ({
  page,
  signedIn,
}) => {
  const played = WORDS.slice(0, 4);
  const types = WORD_TYPES.filter((k) => played.some((w) => w.wordType === k));
  const groups = new Set(
    offeredGrammar(await loadPack(PACK)).map((g) => g.group),
  );
  const skills = en.progressPage.breakdown.skills;

  await seedHistory(
    signedIn.id,
    [60, 30, 10, 1].map((daysAgo) => ({
      daysAgo,
      rounds: played.map((w) => right(w)),
    })),
  );
  await page.goto("/wordbook/progress");

  const table = breakdown(page);
  const [type] = types;
  const name = skills[type];
  const row = table.getByRole("button", {
    name: new RegExp(`^${escapeRegExp(name.toUpperCase())}`),
  });

  // The four word types, LISTENING, SENTENCE ORDER and the pack's grammar groups, every one but the played words' types NOT PLAYED YET.
  await expect(byLink(page, "skill")).toHaveAttribute("aria-current", "page");
  await expect(table.getByRole("listitem")).toHaveCount(6 + groups.size);
  await expect(
    table.getByText(en.progressPage.breakdown.notPlayed),
  ).toHaveCount(6 + groups.size - types.length);
  await expect(row).toContainText(
    new RegExp(
      `\\d+/${String(WORDS.filter((w) => w.wordType === type).length)}`,
    ),
  );

  await expectHydrated(row);
  await expect(row).toHaveAttribute("aria-expanded", "false");
  await row.click();
  await expect(row).toHaveAttribute("aria-expanded", "true");

  const per = `for ${name}, ${en.progressPage.per["4w"]}`;

  for (const chartName of [
    "Solid items",
    "Share of right answers",
    "Average answer time",
    "Share of answers too slow",
  ]) {
    await expect(chart(page, chartName, per)).toBeVisible();
  }

  // The keyboard closes it as the pointer opened it.
  await row.press("Enter");
  await expect(row).toHaveAttribute("aria-expanded", "false");
  await expect(chart(page, "Solid items", per)).toHaveCount(0);

  // An old GAME link, from before SKILL took its place, shows SKILL.
  await page.goto("/wordbook/progress?by=game");
  await expect(byLink(page, "skill")).toHaveAttribute("aria-current", "page");
  await expect(row).toBeVisible();

  await byLink(page, "difficulty").click();
  await expect(page).toHaveURL(/\?by=difficulty$/);
  await expect(
    table.getByRole("button", {
      name: new RegExp(`^${en.difficulty.names.easy}`),
    }),
  ).toBeVisible();

  await windowLink(page, "3m").click();
  await expect(page).toHaveURL(/\?window=3m&by=difficulty$/);

  await byLink(page, "prompt").click();
  await expect(page).toHaveURL(/\?window=3m&by=prompt$/);
  await expect(byLink(page, "prompt")).toHaveAttribute("aria-current", "page");
  await expect(
    table.getByText(en.progressPage.breakdown.notPlayed),
  ).toHaveCount(3);
});

test("TOPIC breaks BREAKDOWN down by topic, each out of its words, and a card opens to its charts", async ({
  page,
  signedIn,
}) => {
  const played = WORDS.slice(0, 4);

  await seedHistory(
    signedIn.id,
    [60, 30, 10, 1].map((daysAgo) => ({
      daysAgo,
      rounds: played.map((w) => right(w)),
    })),
  );
  await page.goto("/wordbook/progress");

  const topicOf = (w: (typeof WORDS)[number]) =>
    "topics" in w ? (w.topics ?? []) : [];
  const [topic] = TOPICS.filter((k) =>
    played.some((w) => topicOf(w).includes(k)),
  );
  const unplayed = TOPICS.filter(
    (k) => !played.some((w) => topicOf(w).includes(k)),
  );
  const words = WORDS.filter((w) => topicOf(w).includes(topic)).length;
  const name = en.topics.names[topic];

  await expectHydrated(byLink(page, "topic"));
  await byLink(page, "topic").click();
  await expect(page).toHaveURL(/\?by=topic$/);
  await expect(byLink(page, "topic")).toHaveAttribute("aria-current", "page");

  const table = breakdown(page);
  const row = table.getByRole("button", {
    name: new RegExp(`^${escapeRegExp(name)}`),
  });

  await expect(row).toContainText(new RegExp(`\\d+/${String(words)}`));
  await expect(
    table.getByText(en.progressPage.breakdown.notPlayed),
  ).toHaveCount(unplayed.length);

  await expectHydrated(row);
  await row.click();
  await expect(row).toHaveAttribute("aria-expanded", "true");
  await expect(
    chart(
      page,
      "Solid items",
      `in ${name.toLowerCase()}, ${en.progressPage.per["4w"]}`,
    ),
  ).toBeVisible();

  await page.reload();
  await expect(byLink(page, "topic")).toHaveAttribute("aria-current", "page");
});

test("GRAMMAR breaks BREAKDOWN down by grammar point, each with its label, and a card opens to its charts", async ({
  page,
  signedIn,
}) => {
  const points = offeredGrammar(await loadPack(PACK));
  const [first, second] = points;

  await seedHistory(
    signedIn.id,
    [60, 30, 10, 1].map((daysAgo) => ({
      daysAgo,
      minigameId: "gap-guard",
      rounds: [rightGap(first.id), rightGap(second.id)],
    })),
  );
  await page.goto("/wordbook/progress");
  await expectHydrated(byLink(page, "grammar"));
  await byLink(page, "grammar").click();
  await expect(page).toHaveURL(/\?by=grammar$/);
  await expect(byLink(page, "grammar")).toHaveAttribute("aria-current", "page");

  const table = breakdown(page);
  const card = (point: (typeof points)[number]) =>
    table.getByRole("button", {
      name: new RegExp(
        `^${escapeRegExp(`${point.target} ${point.base.toUpperCase()}`)}`,
      ),
    });
  const labels = Object.values(en.wordbook.labels).join("|");

  // One card per offered grammar point, those never answered NOT PLAYED YET.
  await expect(card(first)).toContainText(new RegExp(`(${labels})`));
  await expect(
    table.getByText(en.progressPage.breakdown.notPlayed),
  ).toHaveCount(points.length - 2);

  const per = (point: (typeof points)[number]) =>
    `for ${point.target}, ${en.progressPage.per["4w"]}`;

  await expectHydrated(card(first));
  await card(first).click();
  await expect(card(first)).toHaveAttribute("aria-expanded", "true");
  await expect(chart(page, "Share of right answers", per(first))).toBeVisible();
  await expect(chart(page, "Average answer time", per(first))).toBeVisible();
  // One item is only ever 0 or 1 SOLID: no SOLID chart.
  await expect(chart(page, "Solid items", per(first))).toHaveCount(0);

  // Opening another closes the first.
  await card(second).click();
  await expect(card(second)).toHaveAttribute("aria-expanded", "true");
  await expect(card(first)).toHaveAttribute("aria-expanded", "false");

  await page.reload();
  await expect(byLink(page, "grammar")).toHaveAttribute("aria-current", "page");
});
