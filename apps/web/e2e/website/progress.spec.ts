import { en } from "@fluency-arcade/core/i18n/en";
import { breakdownAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { WORD_TYPES } from "@fluency-arcade/core/packs/wordTypes";
import { expect, type Page } from "@playwright/test";

import { PACK, test as guest } from "../fixtures/guest";
import { right, seedHistory, WORDS, wrong } from "../fixtures/history";
import { expectHydrated } from "../fixtures/hydration";
import { test } from "../fixtures/premium";
import { PLAYER_NAME, test as signedIn } from "../fixtures/signedIn";
import { escapeRegExp, t } from "../fixtures/text";
import { expectOwnPages, failRead, GAME_APP } from "./site";

/**
 * The new website's Progress page (#1548): today's page, whose parts have
 * their own tests (`progressPage.spec.ts`), read here from the API with the
 * visitor's cookie.
 */

const text = en.progressPage;

const PLAYED = WORDS.slice(0, 4);

/** Two months of PLAYED answered right, and one word missed each time. */
const history = [60, 30, 10, 1].map((daysAgo) => ({
  daysAgo,
  rounds: [...PLAYED.map((w) => right(w)), wrong(WORDS[5])],
}));

const windowLink = (page: Page, window: keyof typeof text.windows) =>
  page
    .getByRole("navigation", { name: text.windowLabel })
    .getByRole("link", { name: text.windows[window] });

const breakdown = (page: Page) =>
  page.getByRole("region", { name: text.breakdown.name });

const byLink = (page: Page, by: keyof typeof text.breakdown.by) =>
  breakdown(page)
    .getByRole("navigation", { name: text.breakdown.switchLabel })
    .getByRole("link", { name: text.breakdown.by[by] });

const scrolled = (page: Page) => page.evaluate(() => Math.round(scrollY));

test("a signed-in player's page switches window and breakdown in its address without moving, and a card opens", async ({
  page,
  signedIn: player,
}) => {
  await seedHistory(player.id, history);

  const answer = await page.goto(`/wordbook/progress?course=${PACK}`);

  expect(answer?.headers()["cache-control"]).toBe("private, no-store");
  await expect(
    page.getByRole("link", {
      name: t("account.accountAria", { name: PLAYER_NAME }),
    }),
  ).toHaveAttribute("href", `${GAME_APP}/account?course=${PACK}`);
  await expect(windowLink(page, "4w")).toHaveAttribute("aria-current", "page");

  await byLink(page, "difficulty").scrollIntoViewIfNeeded();

  const before = await scrolled(page);

  expect(before).toBeGreaterThan(0);
  await expectHydrated(byLink(page, "difficulty"));
  await byLink(page, "difficulty").click();
  await expect(page).toHaveURL(
    `/wordbook/progress?by=difficulty&course=${PACK}`,
  );
  await expect(byLink(page, "difficulty")).toHaveAttribute(
    "aria-current",
    "page",
  );

  const card = breakdown(page).getByRole("button", {
    name: new RegExp(`^${escapeRegExp(en.difficulty.names.easy)}`),
  });

  await expect(card).toHaveAttribute("aria-expanded", "false");
  expect(await scrolled(page)).toBe(before);
  await card.click();
  await expect(card).toHaveAttribute("aria-expanded", "true");
  await expect(
    breakdown(page)
      .getByRole("img", { name: /^Solid items, / })
      .first(),
  ).toBeVisible();

  await windowLink(page, "3m").click();
  await expect(page).toHaveURL(
    `/wordbook/progress?window=3m&by=difficulty&course=${PACK}`,
  );
  await expect(windowLink(page, "3m")).toHaveAttribute("aria-current", "page");
});

test("a read that fails says so in its own part, and RETRY fills it in", async ({
  page,
  context,
  baseURL,
  signedIn: player,
}) => {
  await seedHistory(player.id, history);
  const mend = await failRead(
    context,
    baseURL,
    breakdownAddress(PACK, "4w", "skill"),
  );

  await page.goto("/wordbook/progress");

  const failed = breakdown(page).getByRole("alert");
  const type = WORD_TYPES.find((k) => PLAYED.some((w) => w.wordType === k));
  const card = breakdown(page).getByRole("button", {
    name: new RegExp(
      `^${escapeRegExp(text.breakdown.skills[type ?? "noun"].toUpperCase())}`,
    ),
  });

  await expect(failed).toContainText(en.wordbook.loadFailed);
  await expect(page.getByRole("alert")).toHaveCount(1);
  await expect(
    page.getByRole("region", { name: text.coverage.name }),
  ).toBeVisible();

  const retry = failed.getByRole("button", { name: en.wordbook.retry });

  await expectHydrated(retry);
  await mend();
  await retry.click();
  await expect(card).toBeVisible();
  await expect(failed).toHaveCount(0);
});

test("a window asked for with no connection says it didn't load, and TRY AGAIN shows it once there is one", async ({
  page,
  context,
  signedIn: player,
}) => {
  await seedHistory(player.id, history);
  await page.goto(`/wordbook/progress?course=${PACK}`);
  await expectHydrated(windowLink(page, "3m"));
  await context.setOffline(true);
  await windowLink(page, "3m").click();

  const failed = page.getByRole("alert");

  await expect(failed).toContainText(en.wordbook.loadFailed);
  await expect(
    page.getByRole("heading", { level: 1, name: text.title }),
  ).toBeVisible();
  await expect(page).toHaveTitle(
    new RegExp(`^${escapeRegExp(text.pageTitle)} `),
  );

  await context.setOffline(false);
  await failed.getByRole("button", { name: en.wordbook.retry }).click();
  await expect(windowLink(page, "3m")).toHaveAttribute("aria-current", "page");
  await expect(failed).toHaveCount(0);
});

signedIn(
  "a free account that has played sees its premium parts locked, each leading to the game app's premium screen",
  async ({ page, signedIn: player }) => {
    await seedHistory(player.id, history);
    await page.goto("/wordbook/progress");

    const locks = page.getByRole("main").getByRole("link", {
      name: new RegExp(`, ${escapeRegExp(en.premium.title)}$`),
    });

    await expect(locks.first()).toHaveAttribute(
      "href",
      `${GAME_APP}/premium?course=${PACK}`,
    );
    await expect(
      breakdown(page).getByRole("button", { expanded: false }),
    ).toHaveCount(0);
  },
);

guest(
  "a visitor who isn't signed in sees the sign-in message, whose button opens the game app's sign-in",
  async ({ page }) => {
    const signInUrl = `${GAME_APP}/sign-in?course=${PACK}`;

    await page.route(`${GAME_APP}/**`, (route) => route.fulfill({ body: "" }));
    await page.goto("/wordbook/progress");
    await expect(
      page.getByRole("heading", { name: en.wordbook.guestTitle }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: en.account.signInAria }),
    ).toHaveAttribute("href", signInUrl);

    const signIn = page
      .getByRole("main")
      .getByRole("button", { name: en.account.signIn });

    await expectHydrated(signIn);
    await signIn.click();
    await expect(page).toHaveURL(signInUrl);
  },
);

guest(
  "two players reading at once each see only their own page",
  async ({ browser, baseURL }) => {
    await expectOwnPages(
      browser,
      baseURL,
      () => `/wordbook/progress?course=${PACK}`,
    );
  },
);
