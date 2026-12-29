/**
 * An account's round log as the Wordbook and the Progress page read it
 * (#1563): a row for each item, its answers in one string
 * (`data/answerLogRead.ts`). A request holds only the strings while it waits
 * for its other reads, and then works through the answers an item at a time.
 */
import type { TimedAnswerRow } from "@fluency-arcade/core/game/fsrs/dueCards";

/**
 * An item with its answers, separated by commas. An answer is its prompt
 * kind, outcome, rating, how it was answered (`-` for none), time in ms and
 * how long it took (left out for a timeout), separated by spaces.
 */
export type PackedItem = { itemId: string; answers: string };

/** One answer to an item. */
function unpackAnswer(itemId: string, answer: string): TimedAnswerRow {
  const [promptKind, outcome, rating, answerBy, at, took] = answer.split(" ");

  // The columns' own values, which their types in the schema vouch for.
  return {
    itemId,
    promptKind: promptKind as TimedAnswerRow["promptKind"],
    outcome: outcome as TimedAnswerRow["outcome"],
    rating: rating === "-" ? null : (rating as TimedAnswerRow["rating"]),
    answerBy:
      answerBy === "-" ? null : (answerBy as TimedAnswerRow["answerBy"]),
    at: new Date(Number(at)),
    answerMs: took ? Number(took) : null,
  };
}

const unpackItem = ({ itemId, answers }: PackedItem) =>
  answers.split(",").map((answer) => unpackAnswer(itemId, answer));

/** The answers to the items the pack knows, read out of the packed strings anew each time they are gone through. */
export function answerLog(
  packed: readonly PackedItem[],
  known: ReadonlySet<string>,
) {
  /** Each item's answers together, for the `ByItem` functions of the core. */
  const items: Iterable<TimedAnswerRow[]> = {
    *[Symbol.iterator]() {
      for (const item of packed) {
        if (known.has(item.itemId)) {
          yield unpackItem(item);
        }
      }
    },
  };

  /** Every answer, one after another. */
  const rows: Iterable<TimedAnswerRow> = {
    *[Symbol.iterator]() {
      for (const answers of items) {
        yield* answers;
      }
    },
  };

  return { items, rows };
}

/** Every answer with its minigame, out of items packed once for each minigame they were asked in. */
export const gameAnswers = (
  packed: readonly (PackedItem & { game: string })[],
) =>
  packed.flatMap(({ game, ...item }) =>
    unpackItem(item).map((answer) => ({ ...answer, game })),
  );
