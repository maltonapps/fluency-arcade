import { en } from "@fluency-arcade/core/i18n/en";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { expect, type Page } from "@playwright/test";

import { PACK } from "./fixtures/guest";
import {
  everyFinding,
  right,
  seedHistory,
  WORDS,
  wrong,
} from "./fixtures/history";
import { expectHydrated } from "./fixtures/hydration";
import { LIVE_SITE_URL } from "./fixtures/liveSite";
import { givePremium } from "./fixtures/premium";
import { test } from "./fixtures/signedIn";
import { escapeRegExp } from "./fixtures/text";
import {
  openProgress,
  openRow,
  openWordbook,
  wordRow,
} from "./fixtures/wordbook";

/**
 * Detailed stats are premium (#1435, round 80): a free account sees each
 * locked in its place, pressing one opens the premium screen and BACK returns
 * to where the page was, a link to one opens the premium screen too, and no
 * locked figure is in what the server sends. With premium, and on the live
 * site while premium isn't on sale, every stat shows.
 */

const { focus } = en.wordbook;
const text = en.progressPage;

/** A locked part's link: its name with PREMIUM after it. */
const locked = (page: Page, name: string) =>
  page.getByRole("main").getByRole("link", {
    name: `${name}, ${en.premium.title}`,
    exact: true,
  });

const anyLock = (page: Page) =>
  page.getByRole("main").getByRole("link", {
    name: new RegExp(`, ${escapeRegExp(en.premium.title)}$`),
  });

const back = (page: Page) =>
  page.getByRole("banner").getByRole("link", { name: en.nav.backAria });

const region = (page: Page, name: string) => page.getByRole("region", { name });

const scrolled = (page: Page) => page.evaluate(() => Math.round(scrollY));

/** The premium screen, whose BACK goes to `from`. */
async function expectPremium(page: Page, from: string) {
  await expect(page).toHaveURL(
    `/premium?${new URLSearchParams({ from }).toString()}`,
  );
  await expect(
    page.getByRole("heading", { level: 1, name: en.premium.title }),
  ).toBeVisible();
  await expect(back(page)).toHaveAttribute("href", from);
}

/** Presses BACK, or Escape, once it answers. */
async function goBack(page: Page, by: "BACK" | "Escape") {
  await expectHydrated(back(page));

  if (by === "BACK") {
    await back(page).click();
  } else {
    await page.keyboard.press("Escape");
  }
}

test.describe("a free account with something to work on", () => {
  test.beforeEach(async ({ signedIn }) => {
    // Past its first week, or EACH DAY shows the week's squares and has no lanes to lock.
    await seedHistory(
      signedIn.id,
      [
        { daysAgo: 20, rounds: [right(WORDS[30])] },
        ...everyFinding(await loadPack(PACK)),
      ],
      PACK,
    );
  });

  test("the Progress page keeps each premium part's place, locked, beside the free ones", async ({
    page,
  }) => {
    await openProgress(page);

    for (const name of [
      text.windows["3m"],
      text.windows.all,
      text.names.tooSlow,
      focus.troubleTitle,
      focus.weakTopicTitle,
      focus.tripsTitle,
      focus.mixedTitle,
      focus.slowTitle,
    ]) {
      await expect(locked(page, name)).toBeVisible();
    }

    // A ring and a lane.
    await expect(locked(page, text.speed.name)).toHaveCount(2);
    await expect(
      region(page, text.breakdown.name).getByRole("link"),
    ).toHaveCount(4);
    await expect(
      region(page, text.breakdown.name).getByRole("img"),
    ).toHaveCount(0);

    // The first trouble word is real; the rest are one locked item.
    const trouble = region(page, focus.troubleTitle).getByRole("listitem");

    await expect(trouble).toHaveCount(2);
    await expect(trouble.first()).toContainText(/\d+ OF \d+ RIGHT/i);
    await expect(trouble.last()).toHaveText("");
    await expect(region(page, text.coverage.name)).toBeVisible();
    await expect(
      page.getByRole("img", {
        name: new RegExp(`^${escapeRegExp("Solid items")}`),
      }),
    ).toBeVisible();
  });

  for (const by of ["BACK", "Escape"] as const) {
    test(`a locked part opens the premium screen, and ${by} returns to the same place on the page`, async ({
      page,
    }) => {
      await openProgress(page);

      const card = region(page, text.breakdown.name).getByRole("link").first();

      await expectHydrated(card);
      await card.scrollIntoViewIfNeeded();

      const place = await scrolled(page);

      expect(place).toBeGreaterThan(0);
      await card.click();
      await expectPremium(page, "/wordbook/progress");

      await goBack(page, by);
      await expect(page).toHaveURL("/wordbook/progress");
      await expect(card).toBeVisible();
      await expect.poll(() => scrolled(page)).toBe(place);
    });
  }

  for (const query of ["window=3m", "window=all", "by=topic", "by=game"]) {
    test(`a link to ?${query} opens the premium screen, whose BACK goes to 4 WEEKS`, async ({
      page,
    }) => {
      await page.goto(`/wordbook/progress?${query}`);
      await expectPremium(page, "/wordbook/progress");
      await goBack(page, "BACK");
      await expect(page).toHaveURL("/wordbook/progress");
      await expect(locked(page, text.windows["3m"])).toBeVisible();
    });
  }

  test("no locked figure or word is in the pages' source", async ({
    page,
    signedIn,
  }) => {
    // Long words, found nowhere else in a page: the five missed most.
    const long = WORDS.toSorted(
      (a, b) => b.target.length - a.target.length,
    ).slice(0, 5);

    await seedHistory(
      signedIn.id,
      [4, 3, 2, 1, 0].flatMap((daysAgo) => [
        { daysAgo, rounds: long.map((w) => wrong(w)) },
        { daysAgo, rounds: long.map((w) => wrong(w)) },
      ]),
    );

    const progress = await (
      await page.request.get("/wordbook/progress")
    ).text();

    // The first is shown; the others aren't there.
    expect(long.filter((w) => progress.includes(w.target))).toHaveLength(1);

    const wordbook = await (await page.request.get("/wordbook")).text();

    expect(wordbook).not.toMatch(/averageMs\\?":\d/);
    // The weak spots' own data, not the interface texts named after them.
    expect(wordbook).not.toMatch(/(weakWay|weakTopic|mixedUp|slowest)\\?":\{/);
  });

  test("with premium nothing is locked", async ({ page, signedIn }) => {
    await givePremium(signedIn.id);
    await openProgress(page);
    await expect(
      region(page, focus.troubleTitle).getByRole("listitem"),
    ).toHaveCount(5);
    await expect(
      region(page, text.breakdown.name).getByRole("navigation"),
    ).toBeVisible();
    await expect(anyLock(page)).toHaveCount(0);
  });
});

test.describe("an opened word", () => {
  const WORD = WORDS[30];

  test.beforeEach(async ({ signedIn }) => {
    await seedHistory(signedIn.id, [
      { daysAgo: 2, rounds: [right(WORD), wrong(WORD)] },
    ]);
  });

  test("BY GAME and MORE are locked for a free account, and BACK returns with the word still open", async ({
    page,
  }) => {
    await openWordbook(page);
    await openRow(page, WORD.target);

    const more = locked(page, en.wordStats.moreAria);

    await expect(page.getByText(en.wordbook.card.howWell)).toBeVisible();
    await expect(anyLock(page)).toHaveCount(2);
    // Its game by name, with no chart and no time.
    await expect(page.getByText(en.wordStats.keySlower)).toHaveCount(0);

    await more.scrollIntoViewIfNeeded();

    const place = await scrolled(page);

    await more.click();
    await expectPremium(page, "/wordbook");
    await goBack(page, "BACK");
    await expect(page).toHaveURL("/wordbook");
    await expect(wordRow(page, WORD.target)).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(more).toBeVisible();
    await expect.poll(() => scrolled(page)).toBe(place);
  });

  test("a link to its stats page opens the premium screen, whose BACK goes to its list", async ({
    page,
  }) => {
    await page.goto(
      `/wordbook/words/${encodeURIComponent(WORD.id)}?list=${encodeURIComponent("due=40")}`,
    );
    await expectPremium(page, "/wordbook?due=40");
  });

  test("a word never answered is still not found", async ({ page }) => {
    await page.goto(`/wordbook/words/${encodeURIComponent(WORDS[31].id)}`);
    await expect(
      page.getByText(en.notFound.body).filter({ visible: true }),
    ).toBeVisible();
  });
});

test("an account with nothing answered sees no locks", async ({ page }) => {
  await openProgress(page);
  await expect(
    region(page, text.breakdown.name).getByRole("navigation"),
  ).toBeVisible();
  await expect(anyLock(page)).toHaveCount(0);
  await page.goto("/wordbook/progress?window=3m");
  await expect(page).toHaveURL("/wordbook/progress?window=3m");
  await expect(region(page, text.coverage.name)).toBeVisible();
});

test.describe("on the live site, while premium isn't on sale", () => {
  test.use({ baseURL: LIVE_SITE_URL });

  test("a free account has every stat", async ({ page, signedIn }) => {
    await seedHistory(signedIn.id, everyFinding(await loadPack(PACK)), PACK);
    await openProgress(page);
    await expect(
      region(page, focus.troubleTitle).getByRole("listitem"),
    ).toHaveCount(5);
    await expect(region(page, focus.weakSpots).getByRole("group")).toHaveCount(
      4,
    );
    await expect(anyLock(page)).toHaveCount(0);

    await page.goto("/wordbook/progress?window=3m&by=topic");
    await expect(
      region(page, text.breakdown.name).getByRole("listitem").first(),
    ).toBeVisible();
    await expect(page).toHaveURL("/wordbook/progress?window=3m&by=topic");

    const [word] = everyFinding(await loadPack(PACK))[0].rounds;

    await page.goto(`/wordbook/words/${encodeURIComponent(word.itemId)}`);
    await expect(
      page.getByRole("list", { name: en.wordStats.gamesLabel }),
    ).toBeVisible();
  });
});
