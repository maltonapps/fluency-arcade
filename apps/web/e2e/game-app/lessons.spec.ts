import { WORD_LESSON } from "@fluency-arcade/core/config/game";
import { lessonsDoneKey } from "@fluency-arcade/core/features/lessons/lessonsDone";
import { topicLessons } from "@fluency-arcade/core/features/lessons/topicLessons";
import { mainMeaning } from "@fluency-arcade/core/game/types";
import { en } from "@fluency-arcade/core/i18n/en";
import { lessonsAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { loadPack } from "@fluency-arcade/core/packs/index";
import type { WordItem } from "@fluency-arcade/core/packs/types";
import { lessonDone } from "@fluency-arcade/server/schema";
import { expect, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";

import { fastForwardTo } from "../fixtures/duel";
import { test as signedIn, testDb } from "../fixtures/signedIn";
import { t } from "../fixtures/text";

const PACK = "ko-en";
const TOPIC = "food";

/** The topic's tile once it shows `done` lessons done. */
const tile = (page: Page, done: number, of: number) =>
  page.getByRole("button", {
    name: t("lessons.tileAria", { topic: en.topics.names[TOPIC], done, of }),
  });

const meet = (page: Page) =>
  page.getByRole("heading", {
    name: t("lessons.meet", { n: WORD_LESSON.words }),
  });

/** The lesson numbers of the topic on the account. */
async function onAccount(userId: string) {
  const rows = await testDb
    .select({ lesson: lessonDone.lesson })
    .from(lessonDone)
    .where(eq(lessonDone.userId, userId));

  return rows.map((row) => row.lesson).sort((a, b) => a - b);
}

/** Presses a button of the lesson as a player who has read the step: one pressed within a double tap's time of it showing is ignored (`useSettledPress`). */
async function press(page: Page, name: string) {
  await page.clock.runFor(300);
  await page.getByRole("button", { name, exact: true }).click();
}

/** Plays the drill with every pick right, to LESSON DONE. */
async function playDrill(page: Page, words: readonly WordItem[]) {
  const of = 2 * WORD_LESSON.words;

  for (let n = 1; n <= of; n++) {
    const squares = page.getByRole("img", {
      name: t("script.progress", { n, of }),
    });

    await fastForwardTo(page, squares);

    // The card holds the round squares, which have no text, and the prompt.
    const card = (await squares.locator("..").textContent()) ?? "";
    const wordRound = n <= WORD_LESSON.words;
    const word = words.find((w) =>
      wordRound ? card.startsWith(w.target) : card === mainMeaning(w),
    );

    if (!word) {
      throw new Error(`No word of the lesson is the prompt "${card}"`);
    }

    await press(page, wordRound ? mainMeaning(word) : word.target);
  }

  await fastForwardTo(
    page,
    page.getByRole("heading", { name: en.lessons.done }),
  );
}

signedIn.use({ voiceLang: "ko-KR" });

signedIn(
  "LESSONS shows the account's lessons with those this browser held, which join the account, and a finished one is added",
  async ({ page, signedIn: player }) => {
    const lessons = topicLessons(await loadPack(PACK), TOPIC);
    const held = lessonsDoneKey(PACK);

    await testDb
      .insert(lessonDone)
      .values({ userId: player.id, packId: PACK, topic: TOPIC, lesson: 1 });
    // As the app kept them before accounts did.
    await page.addInitScript(
      ([key, done, pack]) => {
        if (sessionStorage.getItem(key) == null) {
          sessionStorage.setItem(key, "seeded");
          localStorage.setItem(key, done);
          localStorage.setItem("word-duel:pack", pack);
        }
      },
      [held, JSON.stringify({ [TOPIC]: [2] }), PACK],
    );

    await page.goto("/study/lessons");
    await expect(tile(page, 2, lessons.length)).toBeEnabled();
    await expect.poll(() => onAccount(player.id)).toEqual([1, 2]);
    await expect
      .poll(() => page.evaluate((key) => localStorage.getItem(key), held))
      .toBeNull();

    // The next one not done, by both.
    await tile(page, 2, lessons.length).click();
    await expect(page).toHaveURL(`/study/lessons/${TOPIC}?n=3`);
    await expect(
      page.getByRole("button", { name: en.lessons.start, exact: true }),
    ).toBeVisible();
    await press(page, en.lessons.start);
    await playDrill(page, lessons[2]);
    await expect.poll(() => onAccount(player.id)).toEqual([1, 2, 3]);

    await page.goto("/study/lessons");
    await expect(tile(page, 3, lessons.length)).toBeVisible();
  },
);

signedIn(
  "a topic pressed while the account is still being read opens its next lesson once it is, and BACK returns to LESSONS",
  async ({ page, signedIn: player }) => {
    const { length: of } = topicLessons(await loadPack(PACK), TOPIC);
    const back = page.getByRole("button", {
      name: en.nav.backAria,
      exact: true,
    });
    let answer = () => {};
    const asked = new Promise<void>((resolve) => {
      answer = resolve;
    });

    await testDb
      .insert(lessonDone)
      .values({ userId: player.id, packId: PACK, topic: TOPIC, lesson: 1 });
    await page.addInitScript((pack) => {
      localStorage.setItem("word-duel:pack", pack);
      // The read's own time limit runs in real time, whatever the page's clock: a slow machine would end the wait early.
      AbortSignal.timeout = () => new AbortController().signal;
    }, PACK);
    await page.route(`**${lessonsAddress(PACK)}`, async (route) => {
      await asked;
      await route.continue();
    });

    await page.goto("/study/lessons");
    await tile(page, 0, of).click();
    await expect(page).toHaveURL(`/study/lessons/${TOPIC}`);
    await expect(meet(page)).toBeVisible();

    // BACK works during the wait.
    await back.click();
    await expect(page).toHaveURL("/study/lessons");
    await tile(page, 0, of).click();
    await expect(meet(page)).toBeVisible();

    answer();
    await expect(page).toHaveURL(`/study/lessons/${TOPIC}?n=2`);
    await expect(
      page.getByRole("button", { name: en.lessons.start, exact: true }),
    ).toBeVisible();
    await back.click();
    await expect(page).toHaveURL("/study/lessons");
    await expect(tile(page, 1, of)).toBeVisible();
  },
);
