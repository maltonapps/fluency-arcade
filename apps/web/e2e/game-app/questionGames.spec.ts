import { RULES } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { duelsAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import { expect, type Page } from "@playwright/test";

import { answersTo, gapAnswers, targetFor } from "../fixtures/answers";
import { fastForwardTo, hearts } from "../fixtures/duel";
import { PACK } from "../fixtures/guest";
import { test } from "../fixtures/signedIn";
import { smallestType, wordsInside } from "../fixtures/wordsInside";

const start = (page: Page) =>
  page.getByRole("button", { name: en.start, exact: true });

/** What the player reads in their own language: Gap Guard's translation, the others' prompt. */
const meaning = (page: Page) => page.locator("div[lang='en'] div[lang='en']");

/** The answers to pick, in the language learned. */
const options = (page: Page) =>
  page.getByRole("button").filter({ has: page.locator("[lang='es']") });

/** The box Word Strike's answer is typed in. */
const box = (page: Page) => page.getByRole("textbox", { name: en.inputLabel });

const gameOver = (page: Page) => page.getByText(en.gameOver, { exact: true });

/** Opens a game in the course the answers are looked up in, up to its START, which has the focus. */
async function open(page: Page, game: string) {
  await page.goto(`/?course=${PACK}`);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("word-duel:pack")))
    .toBe(PACK);
  await page.goto(`/play/${game}`);
  await expect(start(page)).toBeVisible();
}

/** The places of a right and a wrong option in the live round, given the answers it takes. */
async function places(page: Page, answers: readonly string[]) {
  const texts = await options(page).locator("[lang='es']").allInnerTexts();

  return {
    right: texts.findIndex((text) => answers.includes(text)),
    wrong: texts.findIndex((text) => !answers.includes(text)),
  };
}

const gapPlaces = async (page: Page) =>
  places(page, gapAnswers(await meaning(page).innerText()));

test("Gap Guard by keyboard: from START to game over, saved, and START again", async ({
  page,
}) => {
  await open(page, "gap-guard");
  await expect(start(page)).toBeFocused();
  await page.keyboard.press("Enter");

  // The arrows go from one option to the next, and stop at the ends.
  await expect(options(page).first()).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(options(page).nth(1)).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(options(page).first()).toBeFocused();

  // A right answer by its number, then a new round with the focus on its first option.
  const asked = await meaning(page).innerText();

  await page.keyboard.press(String((await gapPlaces(page)).right + 1));
  await expect(meaning(page)).not.toHaveText(asked);
  await expect(hearts(page, RULES.startHearts)).toBeVisible();
  await expect(options(page).first()).toBeFocused();

  // A wrong one: a heart breaks, and the band has the answer.
  await page.keyboard.press(String((await gapPlaces(page)).wrong + 1));
  await expect(page.getByText(en.wrong)).toBeVisible();
  await expect(hearts(page, RULES.startHearts - 1)).toBeVisible();

  const saved = page.waitForResponse(
    (answer) =>
      answer.url().endsWith(duelsAddress()) &&
      answer.request().method() === "POST",
  );

  await fastForwardTo(page, gameOver(page));
  expect((await saved).ok()).toBe(true);
  await expect(start(page)).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(hearts(page, RULES.startHearts)).toBeVisible();
  await expect(options(page).first()).toBeFocused();
});

test("Enter held down from the last answer to game over starts no new game until it is let go", async ({
  page,
}) => {
  await open(page, "gap-guard");
  await page.keyboard.press("Enter");
  await expect(options(page).first()).toBeFocused();
  await page.keyboard.down("Enter");
  await fastForwardTo(page, gameOver(page));
  await expect(start(page)).toBeFocused();

  // The browser's repeats of the key still down.
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await expect(gameOver(page)).toBeVisible();
  await expect(start(page)).toBeFocused();

  await page.keyboard.up("Enter");
  await page.keyboard.press("Enter");
  await expect(gameOver(page)).toBeHidden();
  await expect(hearts(page, RULES.startHearts)).toBeVisible();
});

/** A practice duel of items whose answers are long, or have long readings, in their course. */
const LONG_ANSWERS = [
  { game: "gap-guard", course: "ko-en", item: "grammar.want-to" },
  {
    game: "gap-guard",
    course: "de-en",
    item: "das-vorstellungsgespräch.job-interview",
  },
  { game: "multiple-choice", course: "ko-en", item: "환승하다.transfer" },
  { game: "multiple-choice", course: "zh-en", item: "公共汽车.bus" },
  { game: "matching-pairs", course: "ko-en", item: "환승하다.transfer" },
  {
    game: "matching-pairs",
    course: "zh-en",
    item: "公交车站.bus-stop 电影院.cinema 停车场.car-park 公共汽车.bus 工程师.engineer 火车站.train-station",
  },
  {
    game: "matching-pairs",
    course: "pl-en",
    item: "niebezpieczeństwo.danger prawdopodobnie.probably",
  },
];

for (const { game, course, item } of LONG_ANSWERS) {
  test(`${game}'s long answers are whole and readable at phone width, in ${course}: ${item}`, async ({
    page,
  }) => {
    // Multiple choice asks for the meaning, but for Chinese's, with its readings.
    await page.addInitScript(
      (random) => {
        Math.random = () => random;
      },
      course === "zh-en" ? 0.3 : 0.6,
    );
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(`/?course=${course}`);
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("word-duel:pack")))
      .toBe(course);
    await page.goto(`/play/${game}?practice=${encodeURIComponent(item)}`);
    await start(page).click();

    const answers = page.getByRole("button").filter({
      has: page.locator("[lang]"),
      hasNotText: /^\s*$/,
    });

    await expect(answers.first()).toBeEnabled();
    await page.evaluate(() => document.fonts.ready);

    for (const width of [375, 320]) {
      await page.setViewportSize({ width, height: 667 });

      for (const answer of await answers.all()) {
        await expect.poll(() => wordsInside(answer)).toBe(true);
        expect(await smallestType(answer)).toBeGreaterThanOrEqual(11);
      }
    }
  });
}

test("Japanese and Chinese are drawn in their pack's fonts, changing with the course", async ({
  page,
}) => {
  const font = () =>
    page
      .locator("button [lang]")
      .first()
      .evaluate((el) => getComputedStyle(el).fontFamily);

  for (const course of ["ja-en", "zh-en"]) {
    const [named = ""] = getPackShell(course).meta.fonts?.system ?? [];

    expect(named).not.toBe("");
    await page.goto(`/?course=${course}`);
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("word-duel:pack")))
      .toBe(course);
    await page.goto("/play/multiple-choice");
    await expect(start(page)).toBeVisible();
    await expect.poll(font).toContain(named);
  }
});

test("Multiple choice: Escape is BACK on the ready screen but never in a round, and Enter picks the option with the focus", async ({
  page,
}) => {
  // Each round's way round is random: under 0.5, all ask for the Spanish.
  await page.addInitScript(() => {
    Math.random = () => 0.1;
  });
  await open(page, "multiple-choice");
  await expect(start(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(options(page).first()).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(options(page).first()).toBeFocused();

  const asked = await meaning(page).innerText();
  const { right } = await places(page, answersTo(asked));

  for (let at = 0; at < right; at++) {
    await page.keyboard.press("ArrowRight");
  }

  await expect(options(page).nth(right)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(meaning(page)).not.toHaveText(asked);
  await expect(hearts(page, RULES.startHearts)).toBeVisible();

  await page.goto("/play/multiple-choice");
  await expect(start(page)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL("/arcade");
});

test("Word Strike: the cursor stays in the box from START on, through a right answer and a wrong one", async ({
  page,
}) => {
  await open(page, "word-strike");
  await expect(start(page)).toBeFocused();
  await expect(box(page)).toBeDisabled();
  await page.keyboard.press("Enter");
  await expect(box(page)).toBeFocused();
  await expect(meaning(page)).toBeVisible();

  const asked = await meaning(page).innerText();

  await box(page).pressSequentially(targetFor(asked));
  await page.keyboard.press("Enter");
  await expect(meaning(page)).not.toHaveText(asked);
  await expect(hearts(page, RULES.startHearts)).toBeVisible();
  await expect(box(page)).toBeFocused();
  await expect(box(page)).toHaveValue("");

  await box(page).pressSequentially("zzz");
  await page.keyboard.press("Enter");
  await expect(page.getByText(en.wrong)).toBeVisible();
  await expect(hearts(page, RULES.startHearts - 1)).toBeVisible();
  await expect(box(page)).toBeFocused();
});

test.describe("at phone width", () => {
  test.use({ viewport: { width: 599, height: 800 } });

  test("the options have no number keys", async ({ page }) => {
    await open(page, "gap-guard");
    await start(page).click();
    await expect(options(page).first()).toBeVisible();

    const { wrong } = await gapPlaces(page);

    // The key does nothing, so the option can still be picked.
    await page.keyboard.press(String(wrong + 1));
    await expect(hearts(page, RULES.startHearts)).toBeVisible();
    await options(page).nth(wrong).click();
    await expect(hearts(page, RULES.startHearts - 1)).toBeVisible();
  });
});

test("a game with no desktop layout yet still opens and starts", async ({
  page,
}) => {
  await open(page, "matching-pairs");
  await start(page).click();
  await expect(options(page).first()).toBeVisible();
});
