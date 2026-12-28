import { PACK_COOKIE } from "@fluency-arcade/core/features/language/packCookie";
import { fullSentence } from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import { en } from "@fluency-arcade/core/i18n/en";
import {
  askableGaps,
  getPackShell,
  loadPack,
} from "@fluency-arcade/core/packs/index";
import { expect, type Page, test as base } from "@playwright/test";

import {
  learnContent,
  learnPath,
} from "@fluency-arcade/web-ui/features/learn/learnPage.ts";

import { settingsChip } from "./fixtures/chips";
import { test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { t } from "./fixtures/text";

/**
 * A grammar point on a language's Learn page (#1031): pressing it picks
 * the pack and opens Avalanche run on SENTENCES with only that point's gap
 * sentences, shown as a chip whose × goes back to the player's own
 * settings. The guest starts in Spanish, so the press must pick Korean.
 */

/** Each word of the run's text: every one is its own span. */
const raceText = (page: Page) =>
  page
    .locator("label")
    .filter({ hasText: en.race.textLabel })
    .locator("[lang='ko'] > span");

test.beforeEach(async ({ page }) => {
  // The one-time keyboard tip already seen, so START goes straight to play.
  await page.addInitScript(() => {
    localStorage.setItem("keyboardTip.ko", "1");
  });
});

test("a guest presses a Korean grammar point on its Learn page and plays only its sentences", async ({
  page,
  context,
  baseURL,
}) => {
  const pack = await loadPack("ko-en");
  const point = learnContent(pack).grammar.at(0);

  if (!point) {
    throw new Error("No grammar point on the Korean Learn page");
  }

  // A sentence is typed word by word, its gap filled, split at any space.
  const words = new Set(
    askableGaps(pack)
      .filter((g) => g.tests === point.id)
      .flatMap((g) => fullSentence(g).split(/\s+/u)),
  );
  const clear = page.getByRole("button", {
    name: t("readyChips.grammarClear", {
      form: point.form.text,
      name: point.meaning.text,
    }),
  });

  await page.goto(learnPath(getPackShell("ko-en").meta));
  await page
    .locator("section[aria-labelledby='learn-grammar']")
    .getByRole("button")
    .filter({ hasText: point.form.text })
    .click();
  await expect(page).toHaveURL(
    `/arcade/avalanche-run?grammar=${encodeURIComponent(point.id)}`,
  );
  await expectHydrated(clear);

  // WebKit drops a Secure cookie over http://localhost, where the tests run
  // (players are on https), so it gets the pack the server chose.
  if (
    !(await context.cookies()).some(
      (c) => c.name === PACK_COOKIE && c.value === "ko-en",
    )
  ) {
    await context.addCookies([
      { name: PACK_COOKIE, value: "ko-en", url: baseURL },
    ]);
  }

  // Avalanche run has no SETTINGS (#1247).
  await expect(settingsChip(page)).toHaveCount(0);
  await page.getByRole("button", { name: en.start }).click();

  const text = raceText(page);

  await expect(text.first()).toBeVisible();

  for (const word of await text.allInnerTexts()) {
    expect(words).toContain(word);
  }

  // A reload keeps it; the × goes back to the player's own settings.
  await page.reload();
  await expectHydrated(clear);
  await clear.click();
  await expect(page).toHaveURL("/arcade/avalanche-run");
  await expect(clear).toHaveCount(0);
  await expect(page.getByRole("button", { name: en.start })).toBeFocused();
});

test("an unknown grammar point is ignored", async ({ page }) => {
  await page.goto("/arcade/avalanche-run?grammar=grammar.made-up");
  await expectHydrated(page.getByRole("button", { name: en.start }));
  await expect(
    page.getByRole("button", { name: /^Stop playing only / }),
  ).toHaveCount(0);
});

// Before hydration: the page's own inline scripts reveal its streamed parts, but React's bundles never load, so only the form can act.
base(
  "a Learn page's grammar point is a form, so a press before hydration opens Avalanche run on it",
  async ({ page }) => {
    const point = learnContent(await loadPack("es-en")).grammar.at(0);

    if (!point) {
      throw new Error("No grammar point on the Spanish Learn page");
    }

    await page.route("**/_next/static/chunks/**", (route) => route.abort());
    await page.goto(learnPath(getPackShell("es-en").meta));
    await page
      .locator("section[aria-labelledby='learn-grammar']")
      .getByRole("button")
      .filter({ hasText: point.form.text })
      .click();
    await expect(page).toHaveURL(
      `/arcade/avalanche-run?grammar=${encodeURIComponent(point.id)}`,
    );
  },
);
