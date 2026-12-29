import { chalked } from "@fluency-arcade/core/features/red-pen/redPenRounds";
import { en } from "@fluency-arcade/core/i18n/en";
import type { GapPrompt } from "@fluency-arcade/core/packs/types";
import type { Page } from "@playwright/test";

/** Red pen's board (#1308), as the tests read it. */

/** The sentence's tiles, in order. */
export const tiles = (page: Page) =>
  page.getByRole("group", { name: en.redPen.sentenceAria }).getByRole("button");

/** The sentence's first tile while it can be tapped: a new sentence is up. */
export const liveTile = (page: Page) =>
  page
    .getByRole("group", { name: en.redPen.sentenceAria })
    .locator('button[aria-disabled="false"]')
    .first();

/** ALL GOOD, under the board. */
export const allGood = (page: Page) =>
  page.getByRole("button", { name: en.redPen.allGood });

/** A right answer's band: CORRECT, or STAGE and its number when the answer clears the stage. */
export const hitBand = (page: Page) =>
  page.getByRole("status").filter({
    hasText: new RegExp(
      `${en.correct}|${en.stageUp.replace("{stage}", "\\d+")}`,
    ),
  });

/** A control's own text: its last line, under the key tag a desktop shows. */
export const ownText = (text: string) => text.trim().split("\n").at(-1) ?? "";

/** The sentence on the board: its gap in the pack, its wrong tile's place, or null for a right sentence, and the option chalked in its gap. */
export async function onBoard(
  page: Page,
  gaps: readonly GapPrompt[],
): Promise<{ gap: GapPrompt; wrong: number | null; filling: string }> {
  return sentenceOf(
    gaps,
    (await tiles(page).allInnerTexts()).map(ownText),
    await page.getByRole("main").innerText(),
  );
}

/** `onBoard` from the tiles' words and the text round them, however an app draws them. */
export function sentenceOf(
  gaps: readonly GapPrompt[],
  shown: readonly string[],
  board: string,
): { gap: GapPrompt; wrong: number | null; filling: string } {
  for (const gap of gaps) {
    if (!board.includes(gap.translation)) {
      continue;
    }

    for (const filling of gap.options) {
      const { tiles: chalk, index } = chalked(gap, filling);

      if (chalk.join("\n") === shown.join("\n")) {
        return { gap, wrong: filling === gap.answer ? null : index, filling };
      }
    }
  }

  throw new Error(`No sentence of the pack reads ${shown.join(" ")}`);
}
