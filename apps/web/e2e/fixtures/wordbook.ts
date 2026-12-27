import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Page } from "@playwright/test";

import { expectHydrated } from "./hydration";
import { escapeRegExp } from "./text";

/** The Wordbook's `<main>`, never the hub's, which can stay in the page hidden (#468). */
const wordbook = (page: Page) =>
  page.getByRole("main").filter({
    has: page.getByRole("searchbox", { name: en.wordbook.search }),
  });

/** A label's group, named by its label. */
export const group = (page: Page, label: Label) =>
  wordbook(page).getByRole("group", {
    name: en.wordbook.labels[label],
    exact: true,
  });

/** A label's group's rows, one per word. */
export const groupRows = (page: Page, label: Label) =>
  group(page, label).getByRole("list").first().getByRole("listitem");

/** A word's row, by how it starts: the target-language word, then its meaning; or any of several starts. */
export const wordRow = (page: Page, start: string | string[]) =>
  wordbook(page).getByRole("button", {
    name: new RegExp(`^(?:${[start].flat().map(escapeRegExp).join("|")}) `),
  });

/**
 * Opens a word's row and waits until its drawer has finished opening, so a
 * press inside it lands: the drawer grows in steps inside a clipped box, and
 * Playwright scrolls a link in it into view inside that box, which the next
 * step moves between mouse down and up, so the click missed the link (#1230).
 */
export async function openRow(page: Page, start: string) {
  const row = wordRow(page, start);

  await expectHydrated(row);
  await row.click();

  const details = page.locator(
    `[id="${await row.getAttribute("aria-controls")}"]`,
  );

  await details.evaluate((el) =>
    Promise.all(
      (el.parentElement?.getAnimations() ?? []).map((a) => a.finished),
    ),
  );
}

/** A speed lanes chart in the opened row's BY GAME, by a pattern its name matches ("Word Strike to Spanish, typical speed …"). */
export const laneChart = (page: Page, name: RegExp) =>
  wordbook(page).getByRole("img", { name });

/** PRACTISE, beside PROGRESS's DUE count. */
export const practise = (page: Page) =>
  page
    .getByRole("region", { name: en.wordbook.progress.title })
    .getByRole("link", { name: en.wordbook.focus.practise, exact: true });

/** Opens the Progress page and waits until all of it has loaded. */
export async function openProgress(page: Page) {
  await page.goto("/wordbook/progress");
  await expect(page.locator("main [inert]")).toHaveCount(0);
}

/**
 * Waits until the Wordbook's list has hydrated, so the search, filters and
 * boards take a tap. The player has words.
 */
export async function wordbookReady(page: Page) {
  await expectHydrated(
    wordbook(page).getByRole("searchbox", { name: en.wordbook.search }),
  );
}

/** Opens the Wordbook and waits until it has hydrated. The player has words. */
export async function openWordbook(page: Page, path = "/wordbook") {
  await page.goto(path);
  await wordbookReady(page);
}
