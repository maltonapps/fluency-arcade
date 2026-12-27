import { WORD_LESSON } from "@fluency-arcade/core/config/game";
import { lessonsDoneKey } from "@fluency-arcade/core/features/lessons/lessonsDone";
import { topicLessons } from "@fluency-arcade/core/features/lessons/topicLessons";
import { askedScript } from "@fluency-arcade/core/features/level-check/levelCheck";
import { mainMeaning } from "@fluency-arcade/core/game/types";
import { en } from "@fluency-arcade/core/i18n/en";
import { INTERFACE_LANG_CODES } from "@fluency-arcade/core/i18n/interfaceLangs";
import {
  coursesFor,
  getPackShell,
  hasScriptLesson,
  loadPack,
} from "@fluency-arcade/core/packs/index";
import notes from "@fluency-arcade/core/packs/ko-en/notes.json";
import type { WordItem } from "@fluency-arcade/core/packs/types";
import { expect, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";

import { duel, roundResult } from "../src/server/schema";
import { test } from "./fixtures/guest";
import { lastSaid } from "./fixtures/heard";
import { expectHydrated } from "./fixtures/hydration";
import { test as signedIn, testDb } from "./fixtures/signedIn";
import { t, textIn } from "./fixtures/text";

/**
 * Word lessons (#1299), on the Korean pack: the hub's LESSONS card
 * opens the topics screen, a topic's tile its next lesson, and a lesson is
 * MEET 5 WORDS, a ten-round drill whose missed round comes back, and LESSON
 * DONE. A done lesson fills its square on the topic's tile, in this browser;
 * an account's answers go to its word history.
 */
const PACK = "ko-en";
const TOPIC = "food";

test.use({ guestPack: PACK, voiceLang: "ko-KR" });

const TOPICS_URL = "/study/lessons";
const lessonUrl = (n: number) => `${TOPICS_URL}/${TOPIC}?n=${String(n)}`;

/** The topic's lessons, as the page deals them. */
const lessons = async () => topicLessons(await loadPack(PACK), TOPIC);

const tile = (page: Page, done: number, of: number) =>
  page.getByRole("link", {
    name: t("lessons.tileAria", {
      topic: en.topics.names[TOPIC],
      done,
      of,
    }),
  });

/**
 * Lessons of the topic already done in this browser, kept as the page keeps
 * them. Written once: a later page load leaves what the page added.
 */
const seedDone = (page: Page, done: number[]) =>
  page.addInitScript(
    ([key, value]) => {
      if (localStorage.getItem(key) == null) {
        localStorage.setItem(key, value);
      }
    },
    [lessonsDoneKey(PACK), JSON.stringify({ [TOPIC]: done })],
  );

const meet = (page: Page) =>
  page.getByRole("heading", {
    name: t("lessons.meet", { n: WORD_LESSON.words }),
  });

const start = (page: Page) =>
  page.getByRole("button", { name: en.lessons.start, exact: true });

const squares = (page: Page, n: number) =>
  page.getByRole("img", {
    name: t("script.progress", { n, of: 2 * WORD_LESSON.words }),
  });

/** A round's options: meanings to pick from on a word round, words on a meaning round. */
const options = (page: Page) =>
  page
    .getByRole("group", { name: en.script.meanings })
    .or(page.getByRole("group", { name: en.lessons.words }))
    .getByRole("button");

/** A choice button's text starts with its number key. */
const optionTexts = async (page: Page) =>
  (await options(page).allTextContents()).map((o) => o.slice(1));

/** The round on square `n`: its word, its kind, and where its right option is. */
async function shownRound(page: Page, n: number, words: readonly WordItem[]) {
  // The board holds the round squares, which have no text, and the prompt.
  const board = await squares(page, n).locator("..").textContent();
  const prompt = (board ?? "").trim();
  const texts = await optionTexts(page);
  // A word round shows the word and asks for its meaning; a meaning round the other way.
  const shown = words.find((w) => w.target === prompt);
  const word = shown ?? words.find((w) => mainMeaning(w) === prompt);

  if (!word) {
    throw new Error(`No word of the lesson is the prompt "${prompt}"`);
  }

  return {
    word,
    wordRound: shown != null,
    right: texts.indexOf(shown ? mainMeaning(word) : word.target),
  };
}

/**
 * Answers square `n`'s round: its right option by number key, or a wrong
 * one by tap, then moves on with Enter. Returns the round's word.
 */
async function answer(
  page: Page,
  n: number,
  words: readonly WordItem[],
  right = true,
) {
  await expect(squares(page, n)).toBeVisible();
  await expect(options(page)).toHaveCount(WORD_LESSON.options);

  const round = await shownRound(page, n, words);

  expect(round.right).toBeGreaterThanOrEqual(0);

  if (right) {
    await page.keyboard.press(String(round.right + 1));
  } else {
    const wrong = options(page).nth((round.right + 1) % WORD_LESSON.options);

    await wrong.click();
    // Wrong is red, with the right option teal beside it.
    await expect(wrong).toHaveClass(/wrong/);
  }

  await expect(options(page).nth(round.right)).toHaveClass(/right/);

  if (!round.wordRound) {
    // A word that was picked is said.
    await expect.poll(() => lastSaid(page)).toBe(round.word.target);
  }

  await page.keyboard.press("Enter");

  return round.word;
}

/** Plays the drill on show to LESSON DONE, missing square `miss`'s round once; returns the missed word. */
async function playDrill(
  page: Page,
  words: readonly WordItem[],
  miss?: number,
) {
  const asked: WordItem[] = [];

  for (let n = 1; n <= 2 * WORD_LESSON.words; n++) {
    asked.push(await answer(page, n, words, n !== miss));
  }

  const missed = miss == null ? undefined : asked[miss - 1];

  if (miss != null) {
    // The missed round comes back once, on its own square.
    expect(await answer(page, miss, words)).toBe(missed);
  }

  await expect(
    page.getByRole("heading", { name: en.lessons.done }),
  ).toBeVisible();

  return missed;
}

/** Plays the lesson on show from MEET's START to LESSON DONE. */
async function playLesson(
  page: Page,
  words: readonly WordItem[],
  miss?: number,
) {
  await expectHydrated(start(page));
  await start(page).click();

  return playDrill(page, words, miss);
}

test("a guest plays a lesson by keyboard: MEET, the drill with a miss that comes back, LESSON DONE, and the topic's square stays filled", async ({
  page,
  isMobile,
}) => {
  const all = await lessons();
  const words = all[0];
  // The hub's card: Stik's tip has a LESSONS of its own.
  const card = page
    .getByRole("navigation", { name: en.nav.areasLabel })
    .getByRole("link", { name: en.lessons.title, exact: true });

  await page.goto("/");
  await expectHydrated(card);
  await card.click();
  await expect(page).toHaveURL(TOPICS_URL);
  await expect(
    page.getByRole("heading", { name: en.lessons.title, level: 1 }),
  ).toBeVisible();

  const topics = page
    .getByRole("navigation", { name: en.lessons.topicsLabel })
    .getByRole("link");

  // The ten topics, after Korean's learn-to-read tile (#1343).
  await expect(topics).toHaveCount(Object.keys(en.topics.names).length + 1);

  const first = tile(page, 0, all.length);

  await expectHydrated(first);
  await first.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(lessonUrl(1));

  // MEET 5 WORDS: each word with its meaning, and its note where the pack has one.
  await expect(meet(page)).toBeVisible();
  // Enter on a tile lands on START.
  await expect(start(page)).toBeFocused();
  await expect(
    // A phone shows the short count.
    page.getByText(
      t(isMobile ? "lessons.lessonShort" : "lessons.lesson", {
        n: 1,
        of: all.length,
      }),
      { exact: true },
    ),
  ).toBeVisible();

  const rows = page
    .getByRole("list", { name: en.lessons.wordsLabel })
    .getByRole("listitem");

  await expect(rows).toHaveCount(WORD_LESSON.words);

  for (const [i, word] of words.entries()) {
    await expect(rows.nth(i)).toContainText(word.target);
    await expect(rows.nth(i)).toContainText(mainMeaning(word));

    const note = notes.find((n) => n.itemId === word.id);

    if (note) {
      await expect(rows.nth(i)).toContainText(note.note);
    }
  }

  expect(notes.some((n) => words.some((w) => w.id === n.itemId))).toBe(true);

  // A row's speaker says its word.
  await expectHydrated(start(page));
  await rows
    .nth(1)
    .getByRole("button", {
      name: t("daily.learn.sayAria", { text: words[1].target }),
    })
    .click();
  await expect.poll(() => lastSaid(page)).toBe(words[1].target);

  // The speaker took focus with the click: back on START, Enter starts the drill.
  await start(page).focus();
  await page.keyboard.press("Enter");

  const missed = await playDrill(page, words, 3);

  // LESSON DONE: a tick by each word but the missed one's cross.
  for (const word of words) {
    await expect(
      page.getByRole("img", {
        name: t(word === missed ? "lessons.markMissed" : "lessons.markRight", {
          word: word.target,
        }),
      }),
    ).toBeVisible();
  }

  const next = page.getByRole("link", { name: en.lessons.next, exact: true });

  await expect(next).toBeFocused();

  // BACK: the tile counts the lesson, and still does after a reload.
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(TOPICS_URL);
  await expect(tile(page, 1, all.length)).toBeVisible();
  await page.reload();
  await expect(tile(page, 1, all.length)).toBeVisible();
  await expect(tile(page, 1, all.length)).toHaveAttribute(
    "href",
    new RegExp(`${TOPIC}\\?n=2$`),
  );
});

test("LEARN HANGUL is the first tile, across the row above the ten topics, and the arrow keys reach it (#1343)", async ({
  page,
}) => {
  await page.goto(TOPICS_URL);

  const tiles = page
    .getByRole("navigation", { name: en.lessons.topicsLabel })
    .getByRole("link");
  const scriptTile = tiles.first();

  await expect(tiles).toHaveCount(11);
  await expect(scriptTile).toHaveAccessibleName(en.script.hangul.title);
  await expect(scriptTile).toHaveAttribute("href", "/read?from=lessons");
  // Its first five letters, and no count.
  await expect(scriptTile).toHaveText(`${en.script.hangul.title}ㅏㅓㅗㅜㅡ`);
  await expectHydrated(tile(page, 0, (await lessons()).length));

  const [scriptBox, firstBox, lastBox] = await Promise.all([
    scriptTile.boundingBox(),
    tiles.nth(1).boundingBox(),
    tiles.last().boundingBox(),
  ]);

  // Above the topics, from the first tile's left edge to the last one's right.
  expect(scriptBox?.x).toBeCloseTo(firstBox?.x ?? -1, 0);
  expect((scriptBox?.x ?? 0) + (scriptBox?.width ?? 0)).toBeCloseTo(
    (lastBox?.x ?? 0) + (lastBox?.width ?? 0),
    0,
  );
  expect((scriptBox?.y ?? 0) + (scriptBox?.height ?? 0)).toBeLessThanOrEqual(
    firstBox?.y ?? 0,
  );

  await tiles.nth(1).focus();
  await page.keyboard.press("ArrowUp");
  await expect(scriptTile).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(scriptTile).not.toBeFocused();
});

test.describe("on a course with no script lesson", () => {
  test.use({ guestPack: "es-en", voiceLang: "es-ES" });

  test("the topics screen has the ten topics only", async ({ page }) => {
    await page.goto(TOPICS_URL);
    await expect(
      page
        .getByRole("navigation", { name: en.lessons.topicsLabel })
        .getByRole("link"),
    ).toHaveCount(10);
  });
});

test("NEXT LESSON opens the next lesson at MEET, the last lesson ends at ALL TOPICS, and AGAIN starts the lesson over", async ({
  page,
}) => {
  const all = await lessons();

  await page.goto(lessonUrl(1));
  await playLesson(page, all[0]);

  const next = page.getByRole("link", { name: en.lessons.next, exact: true });

  await expect(next).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(lessonUrl(2));
  await expect(meet(page)).toBeVisible();
  await expect(
    page
      .getByRole("list", { name: en.lessons.wordsLabel })
      .getByRole("listitem")
      .first(),
  ).toContainText(all[1][0].target);

  await page.goto(lessonUrl(all.length));
  await playLesson(page, all[all.length - 1]);
  await expect(
    page.getByRole("link", { name: en.lessons.allTopics, exact: true }),
  ).toHaveAttribute("href", TOPICS_URL);

  await page.getByRole("button", { name: en.script.again }).click();
  await expect(meet(page)).toBeVisible();
  await expect(start(page)).toBeFocused();
});

test("a topic's address with no number opens its next lesson not done, and an unknown topic or number the topics screen", async ({
  page,
}) => {
  const all = await lessons();

  await seedDone(page, [1, 2]);

  await page.goto(`${TOPICS_URL}/${TOPIC}`);
  await expect(page).toHaveURL(lessonUrl(3));
  await expect(meet(page)).toBeVisible();

  await page.goto(TOPICS_URL);
  await expect(tile(page, 2, all.length)).toBeVisible();

  for (const unknown of [
    `${TOPICS_URL}/nothing`,
    lessonUrl(all.length + 1),
    lessonUrl(0),
    `${TOPICS_URL}/${TOPIC}?n=two`,
  ]) {
    await page.goto(unknown);
    await expect(page).toHaveURL(TOPICS_URL);
  }
});

test("a drill left halfway starts again from MEET, and keeps nothing", async ({
  page,
}) => {
  const all = await lessons();

  await page.goto(TOPICS_URL);
  await expectHydrated(tile(page, 0, all.length));
  await tile(page, 0, all.length).click();
  await expectHydrated(start(page));
  await start(page).click();
  await answer(page, 1, all[0]);
  await answer(page, 2, all[0]);
  await expect(squares(page, 3)).toBeVisible();

  await page.getByRole("link", { name: en.nav.backAria, exact: true }).click();
  await expect(page).toHaveURL(TOPICS_URL);
  // Not done: the tile still counts none, and opens lesson 1.
  await tile(page, 0, all.length).click();
  await expect(page).toHaveURL(lessonUrl(1));
  await expect(meet(page)).toBeVisible();
  await expect(squares(page, 3)).toBeHidden();
});

signedIn.describe("signed in", () => {
  signedIn.use({ guestPack: PACK, voiceLang: "ko-KR" });

  signedIn(
    "the squares a guest filled stay after signing in, and an account's drill answers go to its word history, with no score",
    async ({ page, signedIn: player }) => {
      const all = await lessons();

      // Lessons 1 and 2 were done in this browser before signing in.
      await seedDone(page, [1, 2]);

      await page.goto(TOPICS_URL);
      await expect(tile(page, 2, all.length)).toBeVisible();
      await expect(tile(page, 2, all.length)).toHaveAttribute(
        "href",
        new RegExp(`${TOPIC}\\?n=3$`),
      );

      await page.goto(lessonUrl(3));
      await playLesson(page, all[2], 2);

      // One record: the ten rounds and the one that came back.
      await expect
        .poll(() =>
          testDb.select().from(duel).where(eq(duel.userId, player.id)),
        )
        .toMatchObject([
          {
            packId: PACK,
            minigameId: "multiple-choice",
            score: 0,
            rounds: 2 * WORD_LESSON.words + 1,
          },
        ]);

      const rounds = await testDb
        .select()
        .from(roundResult)
        .where(eq(roundResult.userId, player.id));

      expect(rounds.filter((r) => r.outcome === "wrong")).toHaveLength(1);
      expect(new Set(rounds.map((r) => r.itemId))).toEqual(
        new Set(all[2].map((w) => w.id)),
      );

      // The account's lesson joins the two already kept, under the one key.
      await page.goto(TOPICS_URL);
      await expect(tile(page, 3, all.length)).toBeVisible();
      expect(
        await page.evaluate(
          (key) => localStorage.getItem(key),
          lessonsDoneKey(PACK),
        ),
      ).toBe(JSON.stringify({ [TOPIC]: [1, 2, 3] }));
    },
  );
});

// Interface text is in the course's base language (ADR 0037): the screens in
// every interface language, on a 320px phone, where the longest must fit.
for (const lang of INTERFACE_LANG_CODES) {
  const course = coursesFor(lang)[0];
  const text = textIn(lang);

  test.describe(`in a course learned from ${lang} (${course.id})`, () => {
    test.use({ guestPack: course.id, voiceLang: course.target.code });

    test("the topics screen, MEET, a round and LESSON DONE are in its language and fit a 320px phone", async ({
      page,
    }) => {
      const words = topicLessons(await loadPack(course.id), TOPIC)[0];
      const fits = async () =>
        expect(
          await page.evaluate(
            () =>
              document.documentElement.scrollWidth <=
              document.documentElement.clientWidth,
          ),
        ).toBe(true);

      await page.setViewportSize({ width: 320, height: 568 });
      await page.goto(TOPICS_URL);
      await expect(
        page.getByRole("heading", { name: text("lessons.title"), level: 1 }),
      ).toBeVisible();

      const topics = page.getByRole("navigation", {
        name: text("lessons.topicsLabel"),
      });

      await expect(
        topics.getByText(text(`topics.names.${TOPIC}`), { exact: true }),
      ).toBeVisible();
      const first = topics
        .getByRole("link")
        .filter({ hasText: text(`topics.names.${TOPIC}`) });
      const script = askedScript(getPackShell(course.id));

      // A course with a script lesson has its tile first, across the row (#1343).
      if (script && hasScriptLesson(course.id)) {
        const scriptTile = topics.getByRole("link").first();
        const [tileBox, rowBox] = await Promise.all([
          scriptTile.boundingBox(),
          topics.boundingBox(),
        ]);

        await expect(scriptTile).toHaveAccessibleName(
          text(`script.${script}.title`),
        );
        expect(tileBox?.width).toBeGreaterThan((rowBox?.width ?? 0) * 0.9);
      }

      await expectHydrated(first);
      await fits();

      await first.click();
      await expect(
        page.getByRole("heading", {
          name: text("lessons.meet", { n: WORD_LESSON.words }),
        }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", {
          name: text(`topics.names.${TOPIC}`),
          level: 1,
        }),
      ).toBeVisible();

      const go = page.getByRole("button", {
        name: text("lessons.start"),
        exact: true,
      });
      const playAll = page.getByRole("button", {
        name: text("daily.learn.playAll"),
      });

      // PLAY ALL shares the heading's row, whole.
      await expect(playAll).toBeVisible();
      await expect(playAll).toBeInViewport({ ratio: 1 });
      await fits();

      await expectHydrated(go);
      await go.click();

      const picks = page
        .getByRole("group", { name: text("script.meanings") })
        .or(page.getByRole("group", { name: text("lessons.words") }))
        .getByRole("button");

      // A round's four options are all on the screen.
      await expect(picks).toHaveCount(WORD_LESSON.options);

      for (const pick of await picks.all()) {
        await expect(pick).toBeInViewport({ ratio: 1 });
      }

      await fits();

      // Every round answered with key 1, right or wrong: each miss comes back once.
      const done = page.getByRole("heading", { name: text("lessons.done") });
      // The next round's first option, not yet marked.
      const live = picks
        .first()
        .and(page.locator(':not([class*="right"]):not([class*="wrong"])'));

      for (let i = 0; i < 4 * WORD_LESSON.words; i++) {
        await page.keyboard.press("1");
        // Key 1's option is teal when right, red when wrong.
        await expect(picks.first()).toHaveClass(/right|wrong/);
        await page.keyboard.press("Enter");
        await expect(done.or(live)).toBeVisible();

        if (await done.isVisible()) {
          break;
        }
      }

      await expect(done).toBeVisible();

      for (const word of words) {
        await expect(
          page.getByRole("listitem").filter({ hasText: word.target }),
        ).toBeVisible();
      }

      // AGAIN and NEXT LESSON share the row, on the screen (pinned to its
      // foot where long words make the board taller than it) and in its width.
      for (const control of [
        page.getByRole("button", { name: text("script.again") }),
        page.getByRole("link", { name: text("lessons.next"), exact: true }),
      ]) {
        await expect(control).toBeInViewport({ ratio: 1 });

        const box = await control.boundingBox();

        expect(box).not.toBeNull();
        expect(box?.x).toBeGreaterThanOrEqual(0);
        expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320);
      }

      await fits();
    });
  });
}
