/**
 * Unit tests for PROGRESS's weeks (#599): solid items at the end of each
 * rolling week and the share of right answers in it.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { AnswerRow } from "../../game/fsrs/dueCards.ts";
import type { PromptKind, Reason } from "../../game/types.ts";
import { progressWeeks } from "./progressWeeks.ts";
import { byItem, labelItems, solidByItem } from "./wordbookLabels.ts";

const NOW = new Date("2026-12-08T12:00:00Z");
const DAY = 86_400_000;

const row = (
  itemId: string,
  daysAgo: number,
  outcome: Reason = "correct",
  promptKind: PromptKind = "toTarget",
): AnswerRow => ({
  answerBy: null,
  itemId,
  promptKind,
  outcome,
  at: new Date(NOW.getTime() - daysAgo * DAY),
});

/** The weeks of `rows` with their own SOLID items. */
const weeksOf = (rows: readonly AnswerRow[], now = NOW) =>
  progressWeeks(rows, solidByItem(byItem(rows)), now);

describe("progressWeeks", () => {
  it("has no weeks before the first round", () => {
    assert.deepEqual(weeksOf([], NOW), []);
  });

  it("has no weeks while the first round is ahead of the clock, however far", () => {
    assert.deepEqual(weeksOf([row("a", -0.1)]), []);
    assert.deepEqual(weeksOf([row("a", -20)]), []);
  });

  it("is one week (the first) while the first round is under 7 days old", () => {
    assert.deepEqual(weeksOf([row("a", 6.9), row("b", 1, "wrong")], NOW), [
      { solid: 0, right: 0.5 },
    ]);
  });

  it("draws only the weeks since the first round, at most 6, oldest first", () => {
    assert.equal(weeksOf([row("a", 7.5)], NOW).length, 2);
    assert.equal(weeksOf([row("a", 20)], NOW).length, 3);
    assert.equal(weeksOf([row("a", 90)], NOW).length, 6);
  });

  it("counts an answer exactly 7 days old in the week before", () => {
    assert.deepEqual(
      weeksOf([row("a", 7, "wrong"), row("b", 0)]).map((w) => w.right),
      [0, 1],
    );
  });

  it("gives each week's share of right answers, null for a week with none, Typing race aside", () => {
    const weeks = weeksOf(
      [
        row("a", 15, "wrong"),
        row("a", 2, "correct"),
        row("b", 3, "timeout"),
        row("c", 1, "correct"),
        row("c", 1, "correct"),
        row("d", 1, "wrong", "typing"),
      ],
      NOW,
    );

    assert.deepEqual(
      weeks.map((w) => w.right),
      [0, null, 0.75],
    );
  });

  it("counts the items SOLID at each week's end, from the answers up to then", () => {
    // Two answers by 35 days ago (NEW then); SOLID now.
    const weeks = weeksOf(
      [60, 55, 30, 1].map((d) => row("s", d)),
      NOW,
    );

    assert.equal(weeks.at(0)?.solid, 0);
    assert.equal(weeks.at(-1)?.solid, 1);
  });

  it("counts as SOLID at each week's end what `labelItems` labels so from the answers up to then", () => {
    const rows = Array.from({ length: 600 }, (_, i) =>
      row(
        `item-${String(i % 23)}`,
        60 - i / 10,
        i % 7 === 3 ? "wrong" : i % 31 === 5 ? "timeout" : "correct",
        i % 3 === 0 ? "toBase" : "toTarget",
      ),
    );
    const solid = Array.from({ length: 6 }, (_, i) => {
      const end = new Date(NOW.getTime() - (5 - i) * 7 * DAY);

      return labelItems(
        rows.filter((r) => r.at <= end),
        end,
      ).filter((item) => item.label.label === "solid").length;
    });

    assert.ok(new Set(solid).size > 1, `solid ${solid.join()}`);
    assert.deepEqual(
      weeksOf(rows, NOW).map((w) => w.solid),
      solid,
    );
  });
});
