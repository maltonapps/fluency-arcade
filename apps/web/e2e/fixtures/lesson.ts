import { WORD_LESSON } from "@fluency-arcade/core/config/game";
import { mainMeaning } from "@fluency-arcade/core/game/types";
import type { WordItem } from "@fluency-arcade/core/packs/types";
import type { Page } from "@playwright/test";

import { t } from "./text";

/** A lesson's drill rounds: each word asked both ways. */
export const DRILL_ROUNDS = 2 * WORD_LESSON.words;

/** The drill's round squares, on round `n`. */
export const drillRound = (page: Page, n: number) =>
  page.getByRole("img", {
    name: t("script.progress", { n, of: DRILL_ROUNDS }),
  });

/** The right answer to round `n`, which is on screen. */
export async function drillAnswer(
  page: Page,
  words: readonly WordItem[],
  n: number,
) {
  // The card holds the round squares, which have no text, and the prompt.
  const card = (await drillRound(page, n).locator("..").textContent()) ?? "";
  const asksMeaning = n <= WORD_LESSON.words;
  const word = words.find((w) =>
    asksMeaning ? card.startsWith(w.target) : card === mainMeaning(w),
  );

  if (!word) {
    throw new Error(`No word of the lesson is the prompt "${card}"`);
  }

  return asksMeaning ? mainMeaning(word) : word.target;
}
