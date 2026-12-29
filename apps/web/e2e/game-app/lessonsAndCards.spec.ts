import { topicLessons } from "@fluency-arcade/core/features/lessons/topicLessons";
import { en } from "@fluency-arcade/core/i18n/en";
import { loadPack } from "@fluency-arcade/core/packs/index";
import type { WordItem } from "@fluency-arcade/core/packs/types";
import { expect, type Locator, type Page } from "@playwright/test";

import { DRILL_ROUNDS, drillAnswer, drillRound } from "../fixtures/lesson";
import { test } from "../fixtures/signedIn";
import { option, sizeSlider, startStudy } from "../fixtures/study";
import { t } from "../fixtures/text";
import { smallestType, wordsInside } from "../fixtures/wordsInside";

/** Lessons and flashcards on a desktop (#1540), by keyboard, on the Korean pack. */
const PACK = "ko-en";
const TOPICS = "/study/lessons";
const FIRST_TOPIC = "food";
/** The widest word of any lesson. */
const LONGEST = "das Vorstellungsgespräch";

test.use({ voiceLang: "ko-KR" });

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

const topics = (page: Page) =>
  page.getByRole("button", { name: /\d+ of \d+ lessons done/ });

/** How many of the tiles are on the first one's row. */
const inFirstRow = (tiles: Locator) =>
  tiles.evaluateAll((all) => {
    const tops = all.map((tile) =>
      Math.round(tile.getBoundingClientRect().top),
    );

    return tops.filter((top) => top === tops.at(0)).length;
  });

/** The drill's answers. */
const answers = (page: Page) =>
  page
    .getByRole("group", {
      name: new RegExp(`^(${en.script.meanings}|${en.lessons.words})$`),
    })
    .getByRole("button");

/** The number key of the drill's answer that is `answer`, or of one that isn't. */
async function keyOf(page: Page, answer: string, right: boolean) {
  const texts = await answers(page).allTextContents();

  // An answer's text starts with its number key.
  return String(texts.findIndex((x) => (x.slice(1) === answer) === right) + 1);
}

/** Answers round `n` right by its number key. */
async function answerRight(page: Page, words: readonly WordItem[], n: number) {
  await expect(drillRound(page, n)).toBeVisible();
  await page.keyboard.press(
    await keyOf(page, await drillAnswer(page, words, n), true),
  );
}

/** Holds Enter down past its first press, which brings up `next`: the repeats don't press that too. */
async function holdEnter(page: Page, next: Locator) {
  await page.keyboard.down("Enter");
  await expect(next).toBeFocused();
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(next).toBeFocused();
}

test("a lesson by keyboard: arrows between the topics, Enter starts and moves on, number keys answer, Escape goes back", async ({
  page,
}) => {
  const [words] = topicLessons(await loadPack(PACK), FIRST_TOPIC);

  await page.goto(`${TOPICS}?course=${PACK}`);
  await expect(topics(page)).toHaveCount(10);
  // Five on a row; a phone's two at a phone's width.
  await expect.poll(() => inFirstRow(topics(page))).toBe(5);
  await page.setViewportSize({ width: 390, height: 800 });
  await expect.poll(() => inFirstRow(topics(page))).toBe(2);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(() => inFirstRow(topics(page))).toBe(5);

  await topics(page).first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(topics(page).nth(1)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(topics(page).nth(6)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowLeft");
  await expect(topics(page).first()).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(button(page, en.lessons.start)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(drillRound(page, 1)).toBeVisible();

  // A miss, with the clock stopped: only Enter can move it on. Picked with
  // Enter too, so the next round's first answer takes the focus it lost.
  await page.clock.pauseAt(Date.now() + 60_000);

  const wrong = await keyOf(page, await drillAnswer(page, words, 1), false);

  await answers(page)
    .nth(Number(wrong) - 1)
    .press("Enter");
  await holdEnter(page, answers(page).first());
  await expect(drillRound(page, 2)).toBeVisible();
  await expect(answers(page).first()).toBeEnabled();
  await page.clock.resume();

  for (let n = 2; n <= DRILL_ROUNDS; n++) {
    await answerRight(page, words, n);
  }

  // The missed round comes back once, after the last.
  await answerRight(page, words, 1);

  await expect(
    page.getByRole("heading", { name: en.lessons.done }),
  ).toBeVisible();
  await expect(button(page, en.lessons.next)).toBeFocused();
  await holdEnter(page, button(page, en.lessons.start));
  await expect(page).toHaveURL(/n=2/);
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(`${TOPICS}?course=${PACK}`);
  await expect(topics(page).first()).toHaveAccessibleName(/: 1 of/);
});

test("LESSON DONE keeps German's longest word inside its tile at every desktop width", async ({
  page,
}) => {
  const lessons = topicLessons(await loadPack("de-en"), "work");
  const at = lessons.findIndex((words) =>
    words.some((w) => w.target === LONGEST),
  );

  await page.goto(`${TOPICS}/work?n=${at + 1}&course=de-en`);
  await button(page, en.lessons.start).press("Enter");

  for (let n = 1; n <= DRILL_ROUNDS; n++) {
    await answerRight(page, lessons[at], n);
  }

  const tile = page
    .getByRole("img", { name: t("lessons.markRight", { word: LONGEST }) })
    .locator("..");

  await expect(tile).toBeVisible();

  for (const width of [600, 620, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect.poll(() => wordsInside(tile), `${width} wide`).toBe(true);
    expect(await smallestType(tile)).toBeGreaterThanOrEqual(11);
  }
});

test("a flashcard session by keyboard: Space and Enter flip, 1 to 4 rate, Escape leaves it for the board", async ({
  page,
}) => {
  const board = page.getByRole("region", { name: en.study.board.title });
  const session = page.getByRole("region", { name: en.study.board.session });
  const card = page.getByRole("button", {
    name: new RegExp(t("study.flipAria", { prompt: "" }).replace(".", "\\.")),
  });
  const rating = (name: string) =>
    page
      .getByRole("group", { name: en.study.rateGroup })
      .getByRole("button", { name: new RegExp(`^${name},`) });

  await page.goto(`/study/session?course=${PACK}`);
  await expect(option(page, en.study.board.deck)).toBeEnabled();

  // Side by side.
  const [options, panel] = [
    await board.boundingBox(),
    await session.boundingBox(),
  ];

  expect(panel?.y).toBe(options?.y);
  expect(panel?.x).toBeGreaterThan((options?.x ?? 0) + (options?.width ?? 0));

  await sizeSlider(page).press("Home");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await startStudy(page, 4).press("Enter");

  for (const [i, [flip, name]] of (
    [
      ["Space", en.study.ratings.again],
      ["Enter", en.study.ratings.hard],
      ["Space", en.study.ratings.good],
      ["Enter", en.study.ratings.easy],
    ] as const
  ).entries()) {
    await expect(card).toBeFocused();

    if (flip === "Enter") {
      await holdEnter(page, rating(en.study.ratings.good));
    } else {
      await page.keyboard.press(flip);
      await expect(rating(en.study.ratings.good)).toBeFocused();
    }

    await expect(rating(name)).toBeVisible();
    await page.keyboard.press(String(i + 1));
  }

  // The one rated AGAIN comes back first, once more.
  await expect(card).toBeFocused();
  await page.keyboard.press("Space");
  await expect(rating(en.study.ratings.good)).toBeFocused();
  await page.keyboard.press("3");
  await expect(
    page.getByRole("img", {
      name: t("study.end.barAria", { again: 1, hard: 1, good: 1, easy: 1 }),
    }),
  ).toBeVisible();
  await expect(button(page, en.study.end.more)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(board).toBeVisible();
});
