/**
 * Unit tests for what PRACTISE asks (#661): the DUE items, in which way,
 * and about how long they take.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { TimedAnswerRow } from "../../game/fsrs/dueCards.ts";
import type { PromptKind, Reason } from "../../game/types.ts";
import {
  answerTimeMs,
  dueItems,
  duePractice,
  practiceMinutes,
} from "./dueToday.ts";
import type { FocusKind } from "./focusKinds.ts";
import type { LabelledItem } from "./wordbookLabels.ts";

const NOW = new Date("2026-12-09T12:00:00Z");

const due = (itemId: string, recall: number): LabelledItem => ({
  itemId,
  label: { label: "due", recall, missedAt: null },
  lastAt: NOW,
  nextDue: NOW,
  studied: false,
});

const learning = (itemId: string): LabelledItem => ({
  itemId,
  label: { label: "learning", due: NOW },
  lastAt: NOW,
  nextDue: NOW,
  studied: false,
});

const row = (
  itemId: string,
  promptKind: PromptKind,
  outcome: Reason = "wrong",
  hoursAgo = 1,
  answerMs: number | null = 2_000,
): TimedAnswerRow => ({
  answerBy: null,
  itemId,
  promptKind,
  outcome,
  answerMs,
  at: new Date(NOW.getTime() - hoursAgo * 3_600_000),
});

const anyAskable = (_kind: FocusKind, ids: readonly string[]) => ids;

describe("dueItems", () => {
  it("lists the DUE items only, lowest recall chance first, ties by item id", () => {
    const items = [due("b", 0.5), learning("l"), due("c", 0.2), due("a", 0.5)];

    assert.deepEqual(
      dueItems(items, []).map((d) => d.itemId),
      ["c", "a", "b"],
    );
  });

  it("gives each the way of its latest miss, Typing race aside, or null if never missed", () => {
    const items = [due("a", 0.1), due("b", 0.2)];
    const rows = [
      row("a", "toBase", "wrong", 5),
      row("a", "gap", "timeout", 2),
      row("a", "typing", "wrong", 1),
      row("b", "matchToTarget", "correct", 1),
    ];

    assert.deepEqual(dueItems(items, rows), [
      { itemId: "a", recall: 0.1, missKind: "gap" },
      { itemId: "b", recall: 0.2, missKind: null },
    ]);
  });
});

describe("duePractice", () => {
  const item = (itemId: string, missKind: FocusKind | null = null) => ({
    itemId,
    recall: 0.1,
    missKind,
  });

  it("asks in the way most of them were last missed in, keeping their order", () => {
    const pick = duePractice(
      [item("a", "toBase"), item("b", "gap"), item("c", "gap"), item("d")],
      anyAskable,
    );

    assert.deepEqual(pick, { kind: "gap", itemIds: ["a", "b", "c", "d"] });
  });

  it("keeps only the items that way can ask", () => {
    const pick = duePractice(
      [item("a", "gap"), item("b", "gap"), item("c")],
      (kind, ids) => (kind === "gap" ? ids.filter((id) => id !== "c") : ids),
    );

    assert.deepEqual(pick, { kind: "gap", itemIds: ["a", "b"] });
  });

  it("asks 20 at most", () => {
    const many = Array.from({ length: 30 }, (_, i) => item(`i${i}`));

    assert.equal(duePractice(many, anyAskable).itemIds.length, 20);
  });

  it("asks nothing with nothing due", () => {
    assert.deepEqual(duePractice([], anyAskable).itemIds, []);
  });
});

describe("answerTimeMs", () => {
  it("averages the right answers of the last 30 days", () => {
    const rows = [
      row("a", "toBase", "correct", 1, 2_000),
      row("b", "gap", "correct", 24 * 29, 4_000),
      row("c", "toBase", "wrong", 1, 9_000),
      row("d", "toBase", "correct", 24 * 31, 9_000),
    ];

    assert.equal(answerTimeMs(rows, NOW), 3_000);
  });

  it("leaves Typing race out, and is 5 s with no right answers", () => {
    assert.equal(
      answerTimeMs([row("a", "typing", "correct", 1, 1_000)], NOW),
      5_000,
    );
    assert.equal(answerTimeMs([], NOW), 5_000);
  });
});

describe("practiceMinutes", () => {
  it("rounds the items times the answer time up to whole minutes", () => {
    assert.equal(practiceMinutes(14, 25_000), 6);
    assert.equal(practiceMinutes(12, 5_000), 1);
  });

  it("covers every item due, past one session's 20", () => {
    // PRACTISE 71 DUE at 3.1 s an answer (#1329).
    assert.equal(practiceMinutes(71, 3_100), 4);
  });

  it("is at least 1", () => {
    assert.equal(practiceMinutes(5, 1_000), 1);
  });
});
