import { en } from "@fluency-arcade/core/i18n/en";
import {
  wordbookAddress,
  wordStatsAddress,
} from "@fluency-arcade/core/lib/apiAddresses";
import { expect, type Page } from "@playwright/test";

import { PACK, test as guest } from "../fixtures/guest";
import { PHRASES, right, seedHistory, WORDS, wrong } from "../fixtures/history";
import { expectHydrated } from "../fixtures/hydration";
import { test } from "../fixtures/premium";
import { test as signedIn } from "../fixtures/signedIn";
import { escapeRegExp } from "../fixtures/text";
import {
  openRow,
  openWordbook,
  practise,
  wordbookReady,
  wordRow,
} from "../fixtures/wordbook";
import { expectOwnPages, expectSignInPanel, failRead, GAME_APP } from "./site";

/**
 * The new website's Wordbook (#1549): today's list, whose parts have their
 * own tests (`wordbook.spec.ts`), read here from the API with the visitor's
 * cookie, its search, filters and open row all in the address.
 */

const text = en.wordbook;

const PLAIN = `/wordbook?course=${PACK}`;

/** A time no other number of the page looks like. */
const TIME_MS = 8765;

const [missed, known] = WORDS;

/** Two days of one word missed, due now, and one word and one phrase right. */
const history = [3, 2].map((daysAgo) => ({
  daysAgo,
  rounds: [
    { ...wrong(missed), answerMs: TIME_MS },
    { ...right(known), answerMs: TIME_MS },
    { ...right(PHRASES[0]), answerMs: TIME_MS },
  ],
}));

const search = (page: Page) =>
  page.getByRole("searchbox", { name: text.search });

const card = (page: Page) => page.getByText(text.card.byGame, { exact: true });

const failedLine = (page: Page) =>
  page.getByRole("alert").filter({ hasText: text.loadFailed });

/** The Wordbook of a player with no words yet, whose export is off. */
async function openWordbookEmpty(page: Page) {
  await page.goto(PLAIN);
  await expect(
    page.getByRole("button", { name: en.study.ankiExportNone }),
  ).toHaveAttribute("aria-disabled", "true");
}

const scrolled = (page: Page) => page.evaluate(() => Math.round(scrollY));

/** Every request the page makes of the site for data from now on. */
function readsOf(page: Page) {
  const reads: string[] = [];

  page.on("request", (request) => {
    const { pathname } = new URL(request.url());

    if (pathname.endsWith(".data")) {
      reads.push(pathname);
    }
  });

  return reads;
}

test("the search, the kind and the open row are in the address, which opens the same place again, and only a row's stats are read", async ({
  page,
  signedIn: player,
}) => {
  await seedHistory(player.id, history);

  const answer = await page.goto(PLAIN);

  expect(answer?.headers()["cache-control"]).toBe("private, no-store");
  await wordbookReady(page);

  const reads = readsOf(page);

  await search(page).pressSequentially(missed.target);
  await expect(search(page)).toHaveValue(missed.target);
  await expect(wordRow(page, known.target)).toHaveCount(0);
  expect(reads).toEqual([]);

  const before = await scrolled(page);

  await openRow(page, missed.target);
  await expect(card(page)).toBeVisible();
  expect(await scrolled(page)).toBe(before);
  // One read, though a press is a hover, a focus and a tap.
  expect(reads).toEqual(["/wordbook/stats.data"]);

  const { searchParams } = new URL(page.url());

  expect(Object.fromEntries(searchParams)).toEqual({
    q: missed.target,
    open: missed.id,
    course: PACK,
  });

  await page.reload();
  await expect(search(page)).toHaveValue(missed.target);
  await expect(wordRow(page, missed.target)).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await expect(card(page)).toBeVisible();

  // Escape closes the row before it is BACK.
  await expectHydrated(wordRow(page, missed.target));
  await page.keyboard.press("Escape");
  await expect(card(page)).toHaveCount(0);
  await expect(page).toHaveURL(
    `/wordbook?${new URLSearchParams({ q: missed.target, course: PACK }).toString()}`,
  );
});

test("PHRASES keeps the course, Back returns to WORDS", async ({
  page,
  signedIn: player,
}) => {
  await seedHistory(player.id, history);
  await openWordbook(page, PLAIN);
  await page
    .getByRole("navigation", { name: text.kindsLabel })
    .getByRole("link", { name: text.kinds.phrases })
    .click();
  await expect(page).toHaveURL(`/wordbook?kind=phrases&course=${PACK}`);
  await expect(wordRow(page, PHRASES[0].target)).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(PLAIN);
  await expect(wordRow(page, known.target)).toBeVisible();
});

test("a scrolled list is where it was after a reload and after coming back from another page", async ({
  page,
  signedIn: player,
}) => {
  await seedHistory(player.id, [
    { daysAgo: 2, rounds: WORDS.slice(0, 45).map((word) => wrong(word)) },
  ]);
  await openWordbook(page, `${PLAIN}&due=45`);
  // Past the end of a page that shows each group's first rows only.
  await page.evaluate(() => {
    scrollTo(0, 2600);
  });

  const before = await scrolled(page);

  expect(before).toBeGreaterThan(2000);
  await page.reload();
  await wordbookReady(page);
  expect(await scrolled(page)).toBe(before);

  await page.goto(`/wordbook/progress?course=${PACK}`);
  await page.goBack();
  await wordbookReady(page);
  expect(await scrolled(page)).toBe(before);
});

test("PRACTISE opens the game app's study mode on the due words, and the other links go where their pages are", async ({
  page,
  signedIn: player,
}) => {
  await seedHistory(player.id, history);
  await openWordbook(page, PLAIN);

  const href = await practise(page).getAttribute("href");
  const url = new URL(href ?? "");

  expect(`${url.origin}${url.pathname}`).toBe(`${GAME_APP}/study/session`);
  expect(Object.fromEntries(url.searchParams)).toEqual({
    deck: "due",
    direction: "toTarget",
    both: "both",
    course: PACK,
  });

  const link = (name: string) => page.getByRole("link", { name, exact: true });

  await expect(link(en.gallery.title)).toHaveAttribute(
    "href",
    `/wordbook/gallery?course=${PACK}`,
  );
  await expect(link(text.progress.allProgress)).toHaveAttribute(
    "href",
    `/wordbook/progress?course=${PACK}`,
  );
  await expect(link(en.nav.backAria)).toHaveAttribute(
    "href",
    `${GAME_APP}/?course=${PACK}`,
  );
});

test("the Anki export downloads every Wordbook item as an .apkg, and with none yet it is disabled and says why", async ({
  page,
  signedIn: player,
}) => {
  await openWordbookEmpty(page);
  await seedHistory(player.id, history);
  // The search changes nothing in the export.
  await openWordbook(page, `${PLAIN}&q=${encodeURIComponent(missed.target)}`);

  const button = page.getByRole("button", {
    name: en.study.ankiExport,
    exact: true,
  });

  await expectHydrated(button);

  const download = page.waitForEvent("download");

  await button.click();

  expect((await download).suggestedFilename()).toMatch(
    /-wordbook-\d{4}-\d{2}-\d{2}\.apkg$/,
  );
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("words that didn't load say so, and TRY AGAIN shows them where the address was, once there is a connection", async ({
  page,
  context,
  baseURL,
  signedIn: player,
}) => {
  await seedHistory(player.id, history);

  const mend = await failRead(context, baseURL, wordbookAddress(PACK));

  await page.goto(`${PLAIN}&q=${encodeURIComponent(missed.target)}`);
  await expect(failedLine(page)).toBeVisible();

  const retry = failedLine(page).getByRole("button", { name: text.retry });

  await expectHydrated(retry);
  await mend();

  // With no connection the page still says so, under its own heading.
  await context.setOffline(true);

  const lost = page.waitForEvent("requestfailed");

  await retry.click();
  await lost;
  await expect(retry).not.toHaveAttribute("aria-disabled");
  await expect(
    page.getByRole("heading", { level: 1, name: text.title }),
  ).toBeVisible();

  await context.setOffline(false);
  await retry.click();
  await expect(wordRow(page, missed.target)).toBeVisible();
  await expect(failedLine(page)).toHaveCount(0);
  await expect(search(page)).toHaveValue(missed.target);
});

test("a row whose stats didn't load opens on what the list knows, and reads them when it is opened again", async ({
  page,
  context,
  baseURL,
  signedIn: player,
}) => {
  await seedHistory(player.id, history);

  const mend = await failRead(
    context,
    baseURL,
    wordStatsAddress(PACK, missed.id),
  );

  await openWordbook(page, PLAIN);
  await openRow(page, missed.target);
  await expect(card(page)).toHaveCount(0);

  await mend();
  await wordRow(page, missed.target).click();
  await openRow(page, missed.target);
  await expect(card(page)).toBeVisible();
});

signedIn(
  "a free account's rows show their figures locked, and no answer time is in anything sent",
  async ({ page, signedIn: player }) => {
    await seedHistory(player.id, history);

    const open = `${PLAIN}&open=${encodeURIComponent(missed.id)}`;
    const stats = `/wordbook/stats.data?${new URLSearchParams({ item: missed.id, course: PACK }).toString()}`;
    const [list, row] = await Promise.all(
      [open, stats].map(async (path) => (await page.request.get(path)).text()),
    );

    expect(list).toContain(missed.id);
    expect(row).toContain('"locked"');

    for (const body of [list, row]) {
      // Whole numbers only: a timestamp can hold the same digits.
      expect(body).not.toMatch(new RegExp(`\\b${String(TIME_MS)}\\b`));
    }

    await page.goto(open);
    await expect(
      page.getByRole("main").getByRole("link", {
        name: new RegExp(`, ${escapeRegExp(en.premium.title)}$`),
      }),
    ).not.toHaveCount(0);
  },
);

guest(
  "a visitor who isn't signed in sees the sign-in message, whose button opens the sign-in panel over the page",
  async ({ page }) => {
    await page.goto(PLAIN);
    await expect(
      page.getByRole("heading", { name: text.guestTitle }),
    ).toBeVisible();
    await expectSignInPanel(page);
  },
);

guest(
  "two players reading at once each see only their own words",
  async ({ browser, baseURL }) => {
    await expectOwnPages(
      browser,
      baseURL,
      ({ id }) => `${PLAIN}&open=${encodeURIComponent(id)}`,
    );
  },
);
