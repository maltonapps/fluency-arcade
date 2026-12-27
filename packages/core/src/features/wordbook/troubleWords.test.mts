/**
 * Unit tests for the Progress page's trouble words (#661): the items an account
 * keeps missing over all time.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { AnswerRow } from "../../game/fsrs/dueCards.ts";
import type { PromptKind, Reason } from "../../game/types.ts";
import { troubleWords } from "./troubleWords.ts";

const NOW = new Date("2026-12-09T12:00:00Z");

const row = (
  itemId: string,
  outcome: Reason,
  hoursAgo: number,
  promptKind: PromptKind = "toBase",
): AnswerRow => ({
  answerBy: null,
  itemId,
  promptKind,
  outcome,
  at: new Date(NOW.getTime() - hoursAgo * 3_600_000),
});

/** An item's answers, oldest first, an hour apart and ending `endHoursAgo` ago. */
const answers = (itemId: string, outcomes: Reason[], endHoursAgo = 1) =>
  outcomes.map((o, i) => row(itemId, o, endHoursAgo + outcomes.length - 1 - i));

const R: Reason = "correct";
const W: Reason = "wrong";
const T: Reason = "timeout";

describe("troubleWords", () => {
  it("keeps items with 4 or more answers and half or fewer right", () => {
    const rows = [
      ...answers("half", [R, R, W, W]),
      ...answers("most", [R, R, R, W]),
      ...answers("few", [W, W, W]),
    ];

    assert.deepEqual(
      troubleWords(rows).map((t) => t.itemId),
      ["half"],
    );
  });

  it("counts right and all answers, and the misses ending at the latest answer", () => {
    const rows = answers("a", [R, W, R, W, T, W]);

    assert.deepEqual(troubleWords(rows), [
      { itemId: "a", right: 2, total: 6, missedLast: 3 },
    ]);
  });

  it("leaves Typing race out", () => {
    const rows = [
      ...answers("a", [W, W, W]),
      row("a", "wrong", 0, "typing"),
      row("b", "wrong", 9, "typing"),
      ...answers("b", [R, W, W, W]),
    ];

    assert.deepEqual(
      troubleWords(rows).map((t) => [t.itemId, t.total]),
      [["b", 4]],
    );
  });

  it("puts the worst share right first, then the latest miss, then item id", () => {
    const rows = [
      ...answers("quarter", [R, W, W, W], 5),
      ...answers("half", [R, R, W, W], 1),
      ...answers("zeroOld", [W, W, W, W], 9),
      ...answers("zeroNew", [W, W, W, W], 2),
      ...answers("tieB", [R, W, W, W], 20),
      ...answers("tieA", [R, W, W, W], 20),
    ];

    assert.deepEqual(
      troubleWords(rows).map((t) => t.itemId),
      ["zeroNew", "zeroOld", "quarter", "tieA", "tieB"],
    );
  });

  it("lists 5 at most, and none for an empty log", () => {
    const rows = ["a", "b", "c", "d", "e", "f"].flatMap((id) =>
      answers(id, [W, W, W, W]),
    );

    assert.equal(troubleWords(rows).length, 5);
    assert.deepEqual(troubleWords([]), []);
  });

  it("reads the answers in time order whatever order the log comes in", () => {
    const rows = answers("a", [W, W, R, W]).toReversed();

    assert.equal(troubleWords(rows).at(0)?.missedLast, 1);
  });
});
