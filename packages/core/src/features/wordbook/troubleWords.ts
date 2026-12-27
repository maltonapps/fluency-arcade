/**
 * The Progress page's trouble words (#661): the items an account keeps missing,
 * over all time and every game and tier. Worked out from the round log on
 * read.
 */
import { WORDBOOK } from "../../config/game.ts";
import type { AnswerRow } from "../../game/fsrs/dueCards.ts";

/** A trouble word: its right and all answers, and the misses in a row ending at its latest answer. */
export type TroubleWord = {
  itemId: string;
  right: number;
  total: number;
  missedLast: number;
};

/** A trouble word with what its order reads: its share right and its latest miss. */
type Ranked = TroubleWord & { share: number; lastMiss: number };

/** One item's answers, as its trouble word reads them. */
function tally(itemId: string, answers: readonly AnswerRow[]): Ranked {
  // React Native's Hermes has no `toSorted` or `Map.groupBy`: copies and loops instead.
  const inOrder = [...answers].sort((a, b) => a.at.getTime() - b.at.getTime());
  const right = inOrder.filter((a) => a.outcome === "correct").length;
  const lastRight = inOrder.findLastIndex((a) => a.outcome === "correct");
  const misses = inOrder.filter((a) => a.outcome !== "correct");

  return {
    itemId,
    right,
    total: inOrder.length,
    missedLast: inOrder.length - 1 - lastRight,
    share: right / inOrder.length,
    lastMiss: misses.at(-1)?.at.getTime() ?? -Infinity,
  };
}

/**
 * Up to `max` items (the Progress page's `WORDBOOK.troubleWords`; every one for
 * study mode's TROUBLE WORDS) among `rows` answered
 * `WORDBOOK.troubleAnswers` times or more (Typing race aside) with
 * `WORDBOOK.troubleRight` of them or fewer right: the worst share right
 * first, then the latest miss, then item id.
 */
export function troubleWords(
  rows: readonly AnswerRow[],
  max: number = WORDBOOK.troubleWords,
): TroubleWord[] {
  const byItem = new Map<string, AnswerRow[]>();

  for (const row of rows) {
    if (row.promptKind !== "typing") {
      const answers = byItem.get(row.itemId);

      if (answers) {
        answers.push(row);
      } else {
        byItem.set(row.itemId, [row]);
      }
    }
  }

  const ranked = [...byItem]
    .map(([itemId, answers]) => tally(itemId, answers))
    .filter(
      (t) =>
        t.total >= WORDBOOK.troubleAnswers && t.share <= WORDBOOK.troubleRight,
    )
    .sort(
      (a, b) =>
        a.share - b.share ||
        b.lastMiss - a.lastMiss ||
        a.itemId.localeCompare(b.itemId),
    );

  return ranked.slice(0, max).map(({ itemId, right, total, missedLast }) => ({
    itemId,
    right,
    total,
    missedLast,
  }));
}
