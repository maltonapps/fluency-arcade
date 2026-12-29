import { WORDBIES } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { duelsAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { expect, type Locator, type Page } from "@playwright/test";

import { answersTo, targetFor } from "../fixtures/answers";
import { chip, chipName } from "../fixtures/chips";
import { fastForwardTo, hearts } from "../fixtures/duel";
import { PACK } from "../fixtures/guest";
import { test } from "../fixtures/signedIn";
import { t } from "../fixtures/text";
import { smallestType, wordsInside } from "../fixtures/wordsInside";

const start = (page: Page) =>
  page.getByRole("button", { name: en.start, exact: true });

/** The Wordbies walking at Stik, in the order they set off. */
const walkers = (page: Page) =>
  page.getByRole("list", { name: en.wordbies.sceneAria }).getByRole("listitem");

/** A walking Wordbie's prompt: its tag's first text, above any letters filled in. */
const promptOf = (walker: Locator) =>
  walker.locator("[lang]").first().innerText();

const box = (page: Page) => page.getByRole("textbox", { name: en.inputLabel });

const score = (page: Page, n: number) =>
  page.getByRole("img", { name: `${en.score} ${String(n)}`, exact: true });

const picks = (page: Page) =>
  page.getByRole("group", { name: en.wordbies.picksLabel }).getByRole("button");

const gameOver = (page: Page) => page.getByText(en.gameOver, { exact: true });

/** Opens Wordbies in the course the answers are looked up in, up to its START, which has the focus. */
async function open(page: Page, course: string = PACK) {
  await page.goto(`/?course=${course}`);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("word-duel:pack")))
    .toBe(course);
  await page.goto("/wordbies");
  await expect(start(page)).toBeFocused();
}

/** Steps the difficulty from NORMAL to EASY, by its key. */
async function setEasy(page: Page) {
  const { label, names } = en.difficulty;

  await page.keyboard.press("1");
  await expect(chip(page, label)).toHaveAccessibleName(
    chipName(label, names.hard),
  );
  await page.keyboard.press("1");
  await expect(chip(page, label)).toHaveAccessibleName(
    chipName(label, names.easy),
  );
}

/** Hides or shows the page, as switching tabs does. */
const setHidden = (page: Page, hidden: boolean) =>
  page.evaluate((h) => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => h,
    });
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => (h ? "hidden" : "visible"),
    });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);

test("Wordbies by keyboard: from START to game over, saved, and START again", async ({
  page,
}) => {
  await open(page);
  await page.keyboard.press("Enter");

  const first = walkers(page).first();

  await fastForwardTo(page, first);
  await expect(box(page)).toBeFocused();

  // A right answer knocks it out, with the cursor still in the box.
  const knocked = await promptOf(first);

  await page.keyboard.type(targetFor(knocked));
  await page.keyboard.press("Enter");
  await expect(score(page, 1)).toBeVisible();
  await expect(box(page)).toHaveValue("");

  // A wrong one locks the box for the stun, and breaks no heart.
  await page.keyboard.type("zzz");
  await page.keyboard.press("Enter");
  await expect(page.getByText(en.wordbies.locked)).toBeVisible();
  await expect(hearts(page, WORDBIES.hearts)).toBeVisible();
  await page.clock.fastForward(WORDBIES.stunMs);
  await expect(box(page)).toBeFocused();

  // Escape is no BACK during a run.
  await page.keyboard.press("Escape");
  await expect(box(page)).toBeFocused();

  const saved = page.waitForResponse(
    (answer) =>
      answer.url().endsWith(duelsAddress()) &&
      answer.request().method() === "POST",
  );

  // The rest walk all the way to Stik, a heart each.
  await fastForwardTo(page, gameOver(page));
  expect((await saved).ok()).toBe(true);
  await expect(
    page.getByText(t("wordbies.result", { score: "0001", wave: 1 }), {
      exact: true,
    }),
  ).toBeVisible();
  await expect(start(page)).toBeFocused();

  // KNOCKED OUT is folded until it is opened.
  // The first of two for a word spelt the same in both languages (real, real).
  const row = page.getByText(knocked, { exact: true }).first();

  await expect(row).toBeHidden();
  await page
    .getByRole("button", { name: t("wordbies.knockedOut", { n: 1 }) })
    .press("Enter");
  await expect(row).toBeVisible();

  await start(page).press("Enter");
  await expect(gameOver(page)).toBeHidden();
  await expect(hearts(page, WORDBIES.hearts)).toBeVisible();
  await expect(box(page)).toBeFocused();
});

test("Wordbies: the ENTER button sends the answer and leaves the cursor in the box, and two quick knockouts show the combo", async ({
  page,
}) => {
  await open(page);
  await page.keyboard.press("Enter");
  await fastForwardTo(page, walkers(page).nth(1));

  const prompts = [
    await promptOf(walkers(page).first()),
    await promptOf(walkers(page).nth(1)),
  ];

  for (const prompt of prompts) {
    await page.keyboard.type(targetFor(prompt));
    await page.getByRole("button", { name: en.wordbies.enterAria }).click();
    await expect(box(page)).toBeFocused();
  }

  await expect(score(page, 2)).toBeVisible();
  await expect(
    page.getByRole("img", { name: t("arcade.comboAria", { n: 2 }) }),
  ).toBeVisible();
});

test("Wordbies on EASY by keyboard: the arrows go along the four answers, and a number picks one", async ({
  page,
}) => {
  await open(page);
  await setEasy(page);
  await page.keyboard.press("Enter");
  await fastForwardTo(page, walkers(page).first());

  await expect(picks(page).first()).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(picks(page).nth(1)).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(picks(page).first()).toBeFocused();

  const place = async (right: boolean) => {
    const answers = answersTo(await promptOf(walkers(page).first()));
    const texts = await picks(page).locator("[lang]").allInnerTexts();

    return texts.findIndex((text) => answers.includes(text) === right) + 1;
  };

  await page.keyboard.press(String(await place(true)));
  await expect(score(page, 1)).toBeVisible();

  // The next one's four, from the first again; a wrong pick costs a heart.
  await fastForwardTo(page, walkers(page).first());
  await expect(picks(page).first()).toBeFocused();
  await page.keyboard.press(String(await place(false)));
  await expect(page.getByText(en.wordbies.locked)).toBeVisible();
  await expect(hearts(page, WORDBIES.hearts - 1)).toBeVisible();
});

test("Wordbies: Escape is BACK on the ready screen", async ({ page }) => {
  await open(page);
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL("/arcade");
});

test("Wordbies: a tab hidden during the countdown starts the run paused, and it plays on once the tab is back", async ({
  page,
}) => {
  await open(page);
  await page.keyboard.press("Enter");
  await setHidden(page, true);

  // Thirty seconds hidden, a second at a time: nothing sets off and no heart breaks.
  for (let s = 0; s < 30; s++) {
    await page.clock.fastForward(1000);
  }

  await expect(hearts(page, WORDBIES.hearts)).toBeVisible();
  await expect(walkers(page)).toHaveCount(0);

  await setHidden(page, false);
  await fastForwardTo(page, walkers(page).first());
  await expect(hearts(page, WORDBIES.hearts)).toBeVisible();
});

test("Wordbies follows the window: EASY's answers stay whole and readable, and the scene fills the board", async ({
  page,
}) => {
  await open(page, "pl-en");
  await setEasy(page);
  await page.keyboard.press("Enter");
  await fastForwardTo(page, walkers(page).first());

  for (const { width, height } of [
    { width: 1920, height: 1080 },
    { width: 1024, height: 768 },
    { width: 768, height: 1024 },
    { width: 620, height: 800 },
  ]) {
    await page.setViewportSize({ width, height });

    const scene = page.getByRole("list", { name: en.wordbies.sceneAria });

    await expect
      .poll(async () => (await scene.boundingBox())?.width ?? 0)
      .toBeGreaterThan(width * 0.9);

    for (const pick of await picks(page).all()) {
      await expect.poll(() => wordsInside(pick)).toBe(true);
      expect(await smallestType(pick)).toBeGreaterThanOrEqual(11);
    }
  }
});

test("Wordbies keeps what is typed when the window is resized across phone width", async ({
  page,
}) => {
  await open(page);
  await page.setViewportSize({ width: 800, height: 900 });
  await page.keyboard.press("Enter");
  await fastForwardTo(page, walkers(page).first());
  await page.keyboard.type("abc");

  for (const width of [560, 800]) {
    await page.setViewportSize({ width, height: 900 });
    // ENTER is a desktop's.
    await expect(
      page.getByRole("button", { name: en.wordbies.enterAria }),
    ).toBeVisible({ visible: width === 800 });
    await expect(box(page)).toHaveValue("abc");
  }
});
