import { SCRIPT_LESSON } from "@fluency-arcade/core/config/game";
import { dealBand } from "@fluency-arcade/core/features/level-check/levelCheck";
import { en } from "@fluency-arcade/core/i18n/en";
import { loadMadeUp, loadPack } from "@fluency-arcade/core/packs/index";
import madeUp from "@fluency-arcade/core/packs/ko-en/madeUp.json";
import letters from "@fluency-arcade/core/packs/ko-en/script.json";
import { expect, type Locator, type Page } from "@playwright/test";

import { test } from "../fixtures/signedIn";
import { t } from "../fixtures/text";
import { wordsInside } from "../fixtures/wordsInside";

/**
 * The level check and LEARN HANGUL on a desktop (#1536), by keyboard, on
 * the Korean pack: a new account's first screens.
 */
const PACK = "ko-en";
const TOPICS = "/study/lessons";

test.use({ voiceLang: "ko-KR" });

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

const group = (page: Page, name: string) => page.getByRole("group", { name });

const heading = (page: Page, name: string) =>
  page.getByRole("heading", { name, exact: true });

const answerTile = (page: Page, name: string) =>
  page.getByRole("radio", { name: new RegExp(name) });

const bandWords = (page: Page, n: number) =>
  group(page, t("levelCheck.bandWords", { n })).getByRole("button");

/** Opens the app at `path` in the course, every deal the same. */
async function open(page: Page, path: string, course = PACK, seed = 0.3) {
  await page.addInitScript((random) => {
    Math.random = () => random;
  }, seed);
  await page.goto(`/?course=${course}`);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("word-duel:pack")))
    .toBe(course);
  await page.goto(path);
}

/** Answers YES to CAN YOU READ HANGUL?, then CONTINUE on WHERE ARE YOU?, which has the focus on its picked tile. */
async function toBandOne(page: Page) {
  await button(page, en.levelCheck.continue).press("Enter");

  const basics = answerTile(page, en.levelCheck.where.basics.name);

  // Tab stops only on the picked answer: on another, it would pick it on the
  // way to CONTINUE. Read from the page, as WebKit's Tab may skip buttons.
  await expect(basics).toBeFocused();
  await expect(page.locator('[role="radio"][tabindex="0"]')).toHaveCount(1);
  await expect(basics).toHaveAttribute("tabindex", "0");
  await button(page, en.levelCheck.continue).press("Enter");
  await expect(bandWords(page, 1).first()).toBeFocused();
}

/** Taps nine of a band's real words with Space. */
async function tapNine(page: Page, tiles: Locator) {
  await expect(tiles).toHaveCount(15);

  const texts = await tiles.allInnerTexts();
  const real = texts.flatMap((text, i) => (madeUp.includes(text) ? [] : [i]));

  for (const i of real.slice(0, 9)) {
    await tiles.nth(i).press("Space");
  }

  await expect(page.getByText(t("levelCheck.tapped", { n: 9 }))).toBeVisible();
}

/** Answers the five quick questions with their number keys; a key held down answers only one. */
async function quickCheck(page: Page) {
  const options = group(page, en.levelCheck.meanings).getByRole("button");

  for (const n of [1, 2, 3, 4, 5]) {
    await expect(
      page.getByText(t("levelCheck.quickCount", { n, of: 5 })),
    ).toBeVisible();
    await expect(options.first()).toBeFocused();
    await page.keyboard.down(String((n % 4) + 1));
    await page.keyboard.down(String((n % 4) + 1));
    await page.keyboard.up(String((n % 4) + 1));
  }
}

/** How many of the tiles are on the first one's row. */
const inFirstRow = (tiles: Locator) =>
  tiles.evaluateAll((all) => {
    const tops = all.map((tile) =>
      Math.round(tile.getBoundingClientRect().top),
    );

    return tops.filter((top) => top === tops.at(0)).length;
  });

test("the level check by keyboard, from the first screen to the hub: bands, number keys, and Enter for CHECK", async ({
  page,
}) => {
  await open(page, "/");
  await toBandOne(page);
  await tapNine(page, bandWords(page, 1));

  // Five on a row; a phone's three at a phone's width, with the taps kept.
  await expect.poll(() => inFirstRow(bandWords(page, 1))).toBe(5);
  await page.setViewportSize({ width: 390, height: 800 });
  await expect.poll(() => inFirstRow(bandWords(page, 1))).toBe(3);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(() => inFirstRow(bandWords(page, 1))).toBe(5);
  await expect(page.getByText(t("levelCheck.tapped", { n: 9 }))).toBeVisible();

  // Band 1 passes and band 2, with nothing tapped, doesn't.
  await button(page, en.levelCheck.next).press("Enter");
  await expect(bandWords(page, 2).first()).toBeFocused();
  await button(page, en.levelCheck.next).press("Enter");
  await quickCheck(page);

  await expect(heading(page, en.levelCheck.resultHeading)).toBeVisible();
  await expect(button(page, en.levelCheck.continue)).toBeFocused();
  await page.keyboard.press("Enter");

  // 5 picks the fifth topic; Enter checks it, though the first has the focus.
  const food = button(page, en.topics.names.food);
  const travel = button(page, en.topics.names.travel);

  await expect(food).toBeFocused();
  await expect(button(page, en.levelCheck.check)).toBeDisabled();
  await page.keyboard.press("5");
  await expect(travel).toHaveAttribute("aria-pressed", "true");
  await expect(food).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Enter");

  await tapNine(
    page,
    group(
      page,
      t("levelCheck.topicWords", { topic: en.topics.names.travel }),
    ).getByRole("button"),
  );
  await button(page, en.levelCheck.next).press("Enter");
  await quickCheck(page);

  await expect(heading(page, en.levelCheck.topicsResultHeading)).toBeVisible();
  await expect(button(page, en.levelCheck.start)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(heading(page, en.levelCheck.topicsResultHeading)).toBeHidden();

  // Had once: the first screen is the hub from now on.
  await page.goto("/");
  await expect(
    page.getByText(en.nav.arcade, { exact: true }).first(),
  ).toBeVisible();
});

test("the level check taken again: Escape is SKIP on TOPICS YOU KNOW?, and BACK before it", async ({
  page,
}) => {
  await open(page, "/level");
  await toBandOne(page);
  await button(page, en.levelCheck.next).press("Enter");
  await expect(button(page, en.levelCheck.continue)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button(page, en.topics.names.food)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL("/arcade");

  await page.goto("/level");
  await expect(
    answerTile(page, en.levelCheck.scriptAnswers.yes.name),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL("/arcade");
});

/** A band 2 with both of French's long words, whatever its other words are. */
async function longWordsSeed() {
  const deck = {
    pack: await loadPack("fr-en"),
    madeUp: await loadMadeUp("fr-en"),
  };
  const seed = Array.from({ length: 20_000 }, (_, i) => i / 20_000).find((n) =>
    LONG.every((word) =>
      dealBand(deck, 2, String(n), 0).some((tile) => tile.text === word),
    ),
  );

  if (seed === undefined) {
    throw new Error("No deal has both words.");
  }

  return seed;
}

const LONG = ["complètement", "probablement"];

for (const width of [375, 320]) {
  test(`the level check's long words are whole in their tiles, ${width} wide`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 667 });
    await open(page, "/level", "fr-en", await longWordsSeed());
    await answerTile(page, en.levelCheck.where.chats.name).click();
    await button(page, en.levelCheck.continue).click();
    await expect(bandWords(page, 2)).toHaveCount(15);
    await page.evaluate(() => document.fonts.ready);

    for (const word of LONG) {
      const tile = bandWords(page, 2).filter({ hasText: word });

      await expect(tile).toHaveText(word);
      await expect.poll(() => wordsInside(tile)).toBe(true);
    }
  });
}

const practise = (page: Page) => button(page, en.script.practise);

/** Answers drill round `n` with its number key, right or wrong, and waits out the beat. */
async function answerRound(page: Page, n: number, right: boolean) {
  await expect(
    page.getByRole("img", {
      name: t("script.progress", { n, of: SCRIPT_LESSON.drillRounds }),
    }),
  ).toBeVisible();

  const hear = t("script.sayLetter", { letter: "" });
  const name = await page
    .getByRole("button", { name: new RegExp(`${hear}$`) })
    .getAttribute("aria-label");
  const sound = letters.find((l) => `${l.letter}${hear}` === name)?.sound;
  const options = await group(page, en.script.sounds)
    .getByRole("button")
    .allTextContents();
  // An answer's text starts with its number key.
  const at = options.findIndex((o) => (o.slice(1) === sound) === right);

  await page.keyboard.press(String(at + 1));
  await page.clock.fastForward(SCRIPT_LESSON.wrongBeatMs);
}

test("LEARN HANGUL by keyboard, opened by NOT YET: Escape goes to the hub", async ({
  page,
}) => {
  await open(page, "/");
  await answerTile(page, en.levelCheck.scriptAnswers.notYet.name).press(
    "Space",
  );
  await button(page, en.levelCheck.continue).press("Enter");
  await expect(heading(page, en.script.hangul.title)).toBeVisible();
  await expect(practise(page)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL("/");
});

test("LEARN HANGUL by keyboard, opened from LESSONS: all eight groups, and back to LESSONS", async ({
  page,
}) => {
  await open(page, TOPICS);
  await page.getByText(en.script.hangul.title, { exact: true }).click();

  for (let n = 1; n <= 8; n++) {
    await expect(practise(page)).toBeFocused();
    await expect(
      page.getByText(t("script.group", { n, of: 8 }), { exact: true }).last(),
    ).toBeVisible();
    await page.keyboard.press("Enter");

    for (let round = 1; round <= SCRIPT_LESSON.drillRounds; round++) {
      await answerRound(page, round, round !== 2);
    }
  }

  await expect(heading(page, en.script.hangul.done)).toBeVisible();
  await expect(button(page, en.lessons.title)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(TOPICS);
});
