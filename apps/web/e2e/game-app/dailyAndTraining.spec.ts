import { DAILY_ITEMS } from "@fluency-arcade/core/config/game";
import { utcDay } from "@fluency-arcade/core/features/daily/daily";
import type { TrainingSet } from "@fluency-arcade/core/features/training/training";
import { en } from "@fluency-arcade/core/i18n/en";
import gaps from "@fluency-arcade/core/packs/es-en/gaps.json";
import { loadPack } from "@fluency-arcade/core/packs/index";
import * as schema from "@fluency-arcade/server/schema";
import { expect, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";

import { answersTo } from "../fixtures/answers";
import { fastForwardTo } from "../fixtures/duel";
import { PACK } from "../fixtures/guest";
import { WORDS } from "../fixtures/history";
import { givePremium } from "../fixtures/premium";
import { test, testDb } from "../fixtures/signedIn";
import { t } from "../fixtures/text";
import { smallestType, wordsInside } from "../fixtures/wordsInside";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

const start = (page: Page) => button(page, en.start);

/** The word or phrase asked, in either language: the interface's own is around the whole page, and the learn screen stays hidden under the quiz. */
const asked = (page: Page) =>
  page.locator("div[lang] div[lang]:not(button *)").filter({ visible: true });

/** The answers to pick from. */
const options = (page: Page) =>
  page.getByRole("button").filter({ has: page.locator("[lang]") });

/** Makes `course` the browser's. */
async function pickCourse(page: Page, course: string) {
  await page.goto(`/?course=${course}`);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("word-duel:pack")))
    .toBe(course);
}

/** Answers the live round by an option's number, right or wrong. */
async function answer(page: Page, right: boolean) {
  await expect(options(page).first()).toBeFocused();

  const answers = answersTo(await asked(page).innerText());
  const texts = await options(page).locator("[lang]").allInnerTexts();
  const at = texts.findIndex((text) => answers.includes(text) === right);

  expect(at, `an option to pick in ${texts.join(", ")}`).toBeGreaterThan(-1);
  await page.keyboard.press(String(at + 1));
}

const dailiesOf = (userId: string) =>
  testDb.select().from(schema.duel).where(eq(schema.duel.userId, userId));

test("a whole daily by keyboard: a reload and Escape in a round cost nothing, and it is saved once", async ({
  page,
  signedIn: player,
}) => {
  test.slow();
  const count = (n: number) =>
    page.getByRole("img", {
      name: t("daily.askedAria", { n, total: DAILY_ITEMS }),
    });

  await pickCourse(page, PACK);
  await page.goto("/daily");
  await page.getByText(en.daily.learn.startQuiz).click();
  await expect(start(page)).toBeFocused();

  // The browser's Back and Forward go through the learn screen, as pages of their own.
  await page.goBack();
  await expect(page.getByText(en.daily.learn.startQuiz)).toBeVisible();
  await page.goForward();
  await expect(start(page)).toBeVisible();
  await start(page).press("Enter");

  // The arrows move between the options, and Escape is never BACK in a round.
  await expect(options(page).first()).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(options(page).nth(1)).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Escape");
  await answer(page, true);
  await expect(count(1)).toBeVisible();

  // Left halfway, it starts over on the quiz.
  await page.reload();
  await expect(start(page)).toBeFocused();
  await expect(count(0)).toBeVisible();
  expect(await dailiesOf(player.id)).toHaveLength(0);
  await page.keyboard.press("Enter");

  // The window narrowed to a phone's and back keeps the round.
  await answer(page, true);
  await expect(count(1)).toBeVisible();
  await page.setViewportSize({ width: 560, height: 800 });
  await expect(count(1)).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(count(1)).toBeVisible();

  await answer(page, false);
  await expect(count(2)).toBeVisible();
  await fastForwardTo(page, page.getByText(en.daily.done));

  await expect(
    page.getByRole("img", {
      name: t("daily.rightAria", { n: 1, total: DAILY_ITEMS }),
    }),
  ).toBeVisible();
  await expect(button(page, en.nav.backAria).last()).toBeFocused();
  await expect.poll(() => dailiesOf(player.id)).toHaveLength(1);

  await page.keyboard.press("Escape");
  await expect(page).toHaveURL("/");

  // Done for today: its address goes back to the menu.
  await page.goto("/daily?quiz=1");
  await expect(page).toHaveURL("/");
  expect(await dailiesOf(player.id)).toHaveLength(1);
});

/** Words with a gap sentence of their own. */
const IDS = (() => {
  const inGaps = new Set(gaps.map((g) => g.tests));

  return WORDS.filter((w) => inGaps.has(w.id)).map((w) => w.id);
})();

/** One set of each reason, in each game, of `size` words. */
const trainingOf = (ids: readonly string[], size: number): TrainingSet[] =>
  (
    [
      [{ kind: "due" }, "multiple-choice"],
      [{ kind: "trouble" }, "matching-pairs"],
      [{ kind: "topic", topic: "travel" }, "gap-guard"],
      [{ kind: "way", way: "toTarget" }, "word-strike"],
    ] as const
  ).map(([reason, game], i) => ({
    reason,
    game,
    direction: game === "word-strike" ? "toTarget" : null,
    itemIds: ids.slice(i * size, (i + 1) * size),
    ms: 60_000,
    right: null,
  }));

/** Keeps today's training as START would have dealt it, for a PREMIUM player. */
async function keepTraining(
  userId: string,
  packId: string,
  sets: TrainingSet[],
) {
  await givePremium(userId);
  await testDb
    .insert(schema.training)
    .values({ userId, packId, day: utcDay(new Date()), sets });
}

const playedSets = async (userId: string) => {
  const kept = await testDb
    .select()
    .from(schema.training)
    .where(eq(schema.training.userId, userId));

  return kept.flatMap(({ sets }) => sets).filter((set) => set.right !== null)
    .length;
};

test("TRAINING by keyboard: Escape in a round does nothing, BACK and a reload keep the set unplayed, and the sets run to the end", async ({
  page,
  signedIn: player,
}) => {
  test.slow();
  await keepTraining(player.id, PACK, trainingOf(IDS, 2));
  await pickCourse(page, PACK);
  await page.goto("/training");
  await start(page).press("Enter");
  await answer(page, true);

  await page.reload();
  await start(page).press("Enter");
  await expect(options(page).first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(options(page).first()).toBeFocused();
  await button(page, en.nav.backAria).click();
  await expect(page).toHaveURL("/");
  expect(await playedSets(player.id)).toBe(0);

  await page.goto("/training");
  await start(page).press("Enter");
  await answer(page, true);
  await expect(
    page.getByRole("img", { name: t("daily.rightAria", { n: 1, total: 2 }) }),
  ).toBeVisible();

  // The other sets follow by themselves; their fuses run out.
  await fastForwardTo(page, page.getByText(en.study.sets.trouble));
  await fastForwardTo(page, page.getByText(en.topics.names.travel));
  await fastForwardTo(page, page.getByRole("textbox", { name: en.inputLabel }));
  await fastForwardTo(page, page.getByText(en.training.done));
  await expect.poll(() => playedSets(player.id)).toBe(4);
  await expect(button(page, en.backToMenu)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/");
});

/** A monitor turned upright: one row of cards, as on any desktop. */
const UPRIGHT_MONITOR = { width: 1200, height: 1600 };

test("TRAINING on a monitor turned upright has its cards in one row, and its end no taller than on a desktop", async ({
  page,
  signedIn: player,
}) => {
  await page.setViewportSize(UPRIGHT_MONITOR);
  await keepTraining(player.id, PACK, trainingOf(IDS, 2));
  await pickCourse(page, PACK);
  await page.goto("/training");
  await expect(start(page)).toBeVisible();

  const cards = [
    en.study.sets.due,
    en.study.sets.trouble,
    en.topics.names.travel,
    "ENGLISH TO SPANISH",
  ].map((name) => page.getByRole("heading", { name, exact: true }));
  const boxes = await Promise.all(cards.map((card) => card.boundingBox()));

  expect(new Set(boxes.map((box) => box?.y)).size).toBe(1);

  await testDb
    .update(schema.training)
    .set({
      sets: trainingOf(IDS, 2).map((set) => ({ ...set, right: set.itemIds })),
    })
    .where(eq(schema.training.userId, player.id));
  await page.reload();
  await expect(button(page, en.backToMenu)).toBeFocused();

  const top = await page.getByText(en.training.done).boundingBox();
  const foot = await button(page, en.backToMenu).boundingBox();

  // The website's board is 497 tall here; an upright tablet's would be 887.
  expect((foot?.y ?? 0) - (top?.y ?? 0)).toBeLessThan(600);
});

/** A phone's layout ends at 600; a tablet held upright, one on its side, a desktop and a laptop's short window. */
const WINDOWS = [
  { width: 600, height: 800 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1366, height: 608 },
];

for (const course of ["de-en", "pl-en", "ja-en", "zh-en"]) {
  test(`TRAINING's longest words are whole on every desktop layout, in ${course}`, async ({
    page,
    signedIn: player,
  }) => {
    const pack = await loadPack(course);
    const inGaps = new Set(pack.gaps.map((g) => g.tests));
    const longest = pack.words
      .filter((w) => inGaps.has(w.id) && !w.retired)
      .toSorted((a, b) => b.target.length - a.target.length)
      .map((w) => w.id);

    await keepTraining(player.id, course, trainingOf(longest, 4));
    await pickCourse(page, course);
    await page.goto("/training");
    await expect(start(page)).toBeVisible();
    await start(page).press("Enter");

    await expect(options(page).first()).toBeFocused();
    await page.evaluate(() => document.fonts.ready);

    for (const window of WINDOWS) {
      await page.setViewportSize(window);

      for (const pick of await options(page).all()) {
        await expect.poll(() => wordsInside(pick)).toBe(true);
        expect(await smallestType(pick)).toBeGreaterThanOrEqual(11);
      }
    }
  });
}

/** The browser lists no voices until the page hears "voices-come". */
const voicesComeLate = (page: Page) =>
  page.addInitScript(() => {
    const speech = window.speechSynthesis;
    const late = speech.getVoices();

    Object.assign(speech, { getVoices: () => [] });
    window.addEventListener("voices-come", () => {
      Object.assign(speech, { getVoices: () => late });
      speech.dispatchEvent(new Event("voiceschanged"));
    });
  });

/** Counts what is said, and the stops since; no saying ends by itself. */
const countSayings = (page: Page) =>
  page.addInitScript(() => {
    const counts = { said: 0, stopped: 0 };

    Object.assign(window, { counts });
    Object.assign(window.speechSynthesis, {
      speak: () => {
        counts.said += 1;
        counts.stopped = 0;
      },
      cancel: () => {
        counts.stopped += 1;
      },
    });
  });

const sayings = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { counts: { said: number; stopped: number } })
        .counts,
  );

test("the daily opens in a browser with no speech voices, and nothing moves when they come late", async ({
  page,
}) => {
  await voicesComeLate(page);
  await pickCourse(page, PACK);
  await page.goto("/daily");

  const startQuiz = page.getByText(en.daily.learn.startQuiz);
  const places = () =>
    page
      .locator("div[lang] div[lang]")
      .evaluateAll((all) =>
        all.map((el) => el.getBoundingClientRect().toJSON() as unknown),
      );

  await expect(startQuiz).toBeVisible();
  await expect(button(page, en.daily.learn.playAll)).toBeHidden();
  await page.evaluate(() => document.fonts.ready);

  const before = [await places(), await startQuiz.boundingBox()];

  await page.evaluate(() => window.dispatchEvent(new Event("voices-come")));
  await expect(button(page, en.daily.learn.playAll)).toBeVisible();
  expect([await places(), await startQuiz.boundingBox()]).toEqual(before);
});

test("START QUIZ stops PLAY ALL, and the quiz's BACK goes to the hub", async ({
  page,
}) => {
  await countSayings(page);
  await pickCourse(page, PACK);
  await page.goto("/daily");
  await button(page, en.daily.learn.playAll).click();
  await expect.poll(async () => (await sayings(page)).said).toBe(1);
  await page.getByText(en.daily.learn.startQuiz).click();
  await expect(start(page)).toBeFocused();
  await expect
    .poll(async () => (await sayings(page)).stopped)
    .toBeGreaterThan(0);
  // Longer than any item could take: the next one is not said.
  await page.clock.fastForward(60_000);
  expect((await sayings(page)).said).toBe(1);

  await button(page, en.nav.backAria).click();
  await expect(page).toHaveURL("/");
});

test("a paused story scene stays quiet when the voices come late", async ({
  page,
}) => {
  await voicesComeLate(page);
  await countSayings(page);
  await pickCourse(page, PACK);
  await page.goto("/story/cafe/listen");
  await expect.poll(async () => (await sayings(page)).said).toBe(1);

  await button(page, en.story.pause).click();
  await page.evaluate(() => window.dispatchEvent(new Event("voices-come")));
  await page.clock.fastForward(1000);
  expect((await sayings(page)).said).toBe(1);

  await button(page, en.story.resume).click();
  await expect.poll(async () => (await sayings(page)).said).toBe(2);
});
