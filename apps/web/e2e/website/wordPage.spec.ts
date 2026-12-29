import { en } from "@fluency-arcade/core/i18n/en";
import { wordStatsAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { expect, type Page } from "@playwright/test";

import { PACK, test as guest } from "../fixtures/guest";
import { right, seedHistory, WORDS, wrong } from "../fixtures/history";
import { expectHydrated } from "../fixtures/hydration";
import { test } from "../fixtures/premium";
import { test as signedIn } from "../fixtures/signedIn";
import { openRow, wordRow } from "../fixtures/wordbook";
import {
  expectOwnPages,
  expectSignInPanel,
  failRead,
  premiumFrom,
  SITE_URL,
} from "./site";

/**
 * The new website's word stats page (#1550): today's page, whose parts have
 * their own tests (`wordStatsPage.spec.ts`), read here from the API with the
 * visitor's cookie, its range and games in the address.
 */

const text = en.wordStats;

const [word, unmet] = WORDS;

const history = [
  { daysAgo: 20, rounds: [right(word)] },
  { daysAgo: 2, rounds: [right(word), wrong(word)] },
];

const pathOf = (id: string) => `/wordbook/words/${encodeURIComponent(id)}`;
const PATH = `${pathOf(word.id)}?course=${PACK}`;

const range = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: text.rangeLabel })
    .getByRole("link", { name, exact: true });

const card = (page: Page) => page.getByRole("heading", { level: 2 });

test("MORE opens a word's page, its range is in the address with nothing read again, and BACK goes to the same list", async ({
  page,
  signedIn: player,
}) => {
  await seedHistory(player.id, history);

  const search = new URLSearchParams({ q: word.target }).toString();
  const list = `/wordbook?${search}&course=${PACK}`;

  await page.goto(list);
  await openRow(page, word.target);
  await page.locator(`main a[href^="${pathOf(word.id)}"]`).click();
  await expect(card(page)).toHaveText(word.target);
  await expect(range(page, text.ranges["30d"])).toHaveAttribute(
    "aria-current",
    "page",
  );

  const reads: string[] = [];

  page.on("request", (request) => {
    reads.push(request.url());
  });

  const week = range(page, text.ranges["7d"]);

  await expectHydrated(week);
  await week.click();
  await expect(week).toHaveAttribute("aria-current", "page");

  const { searchParams } = new URL(page.url());

  expect(Object.fromEntries(searchParams)).toEqual({
    range: "7d",
    list: search,
    course: PACK,
  });
  expect(reads.filter((url) => url.includes(".data"))).toEqual([]);

  await page.reload();
  await expect(week).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: text.backAria, exact: true }).click();
  await expect(page).toHaveURL(list);
  await expect(wordRow(page, word.target)).toBeVisible();
});

test("an unknown word and one never answered are not found, and a known word's page is private", async ({
  page,
  signedIn: player,
}) => {
  await seedHistory(player.id, history);

  const [known, ...missing] = await Promise.all(
    [
      PATH,
      `/wordbook/words/nope?course=${PACK}`,
      `${pathOf(unmet.id)}?course=${PACK}`,
    ].map((path) => page.request.get(path)),
  );

  expect(known.status()).toBe(200);
  expect(known.headers()["cache-control"]).toBe("private, no-store");

  for (const answer of missing) {
    expect(answer.status()).toBe(404);
  }

  await page.goto(`/wordbook/words/nope?course=${PACK}`);
  await expect(
    page.getByRole("heading", { name: en.notFound.title }),
  ).toBeVisible();
});

test("a page that didn't load says so, and TRY AGAIN shows it", async ({
  page,
  context,
  baseURL,
  signedIn: player,
}) => {
  await seedHistory(player.id, history);

  const mend = await failRead(
    context,
    baseURL,
    wordStatsAddress(PACK, word.id),
  );

  await page.goto(PATH);

  const retry = page
    .getByRole("alert")
    .getByRole("button", { name: en.wordbook.retry });

  await expectHydrated(retry);
  await mend();
  await retry.click();
  await expect(card(page)).toHaveText(word.target);
});

signedIn(
  "a free account's opens the premium screen, whose BACK goes to the list",
  async ({ page, signedIn: player }) => {
    await seedHistory(player.id, history);

    const answer = await page.request.get(`${PATH}&list=q%3Da`, {
      maxRedirects: 0,
    });

    expect(answer.status()).toBe(302);
    expect(answer.headers().location).toBe(
      premiumFrom(`${SITE_URL}/wordbook?q=a&course=${PACK}`),
    );
  },
);

guest(
  "a visitor who isn't signed in sees the sign-in message, whose button opens the sign-in panel over the page",
  async ({ page }) => {
    await page.goto(PATH);
    await expect(
      page.getByRole("heading", { name: en.wordbook.guestTitle }),
    ).toBeVisible();
    await expectSignInPanel(page);
  },
);

guest(
  "two players reading at once each see only their own word",
  async ({ browser, baseURL }) => {
    await expectOwnPages(
      browser,
      baseURL,
      ({ id }) => `${pathOf(id)}?course=${PACK}`,
    );
  },
);
