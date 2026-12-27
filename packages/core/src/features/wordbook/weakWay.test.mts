/**
 * Unit tests for WEAK SPOTS' TRIPS YOU UP (#592): the one way of
 * answering the player is weakest at, over the last 30 days.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { AnswerBy, PromptKind } from "../../game/types.ts";
import { type WayRow, weakWay } from "./weakWay.ts";

const NOW = new Date("2026-12-23T12:00:00Z");
const DAY = 24 * 60 * 60 * 1000;

type Round = {
  kind?: PromptKind;
  game?: string;
  by?: AnswerBy | null;
  item?: string;
  daysAgo?: number;
};

/** `n` rounds, `right` of them right, each its own item unless one is given. */
const rounds = (
  n: number,
  right: number,
  { kind = "toBase", game = "gap-guard", by = null, item, daysAgo = 1 }: Round,
): WayRow[] =>
  Array.from({ length: n }, (_, i) => ({
    itemId: item ?? `${kind}-${game}-${String(i)}`,
    promptKind: kind,
    outcome: i < right ? "correct" : i % 2 ? "wrong" : "timeout",
    at: new Date(NOW.getTime() - daysAgo * DAY),
    minigameId: game,
    answerBy: by,
  }));

const ws = (kind: PromptKind, n: number, right: number, round: Round = {}) =>
  rounds(n, right, { kind, game: "word-strike", by: "type", ...round });

const ON = { gaps: true };

describe("weakWay", () => {
  it("is the direction whose share right trails the other ways' by 10 points or more", () => {
    const rows = [...ws("toTarget", 20, 10), ...ws("toBase", 20, 15)];

    assert.deepEqual(weakWay(rows, NOW, ON), {
      way: "toTarget",
      right: 50,
      rest: 75,
    });
  });

  it("needs 20 answers in the way and 20 in the other ways together", () => {
    assert.equal(
      weakWay([...ws("toTarget", 19, 0), ...ws("toBase", 20, 20)], NOW, ON),
      null,
    );
    assert.equal(
      weakWay([...ws("toTarget", 20, 0), ...ws("toBase", 19, 19)], NOW, ON),
      null,
    );
  });

  it("is weak at 10 points behind, not under", () => {
    const at = (right: number) =>
      weakWay([...ws("toTarget", 20, right), ...ws("toBase", 20, 16)], NOW, ON);

    assert.equal(at(14)?.way, "toTarget");
    assert.equal(at(15), null);
    // 70% - 60%, which floating point makes a hair under 0.1.
    assert.equal(
      weakWay([...ws("toTarget", 20, 12), ...ws("toBase", 20, 14)], NOW, ON)
        ?.way,
      "toTarget",
    );
  });

  it("counts every Dance-off round as Listening, apart from the directions", () => {
    const rows = [
      ...rounds(20, 6, { kind: "toTarget", game: "listening", by: "type" }),
      ...rounds(10, 4, { kind: "gap", game: "listening", by: "build" }),
      ...ws("toTarget", 20, 18),
      ...ws("toBase", 20, 18),
    ];

    assert.deepEqual(weakWay(rows, NOW, ON), {
      way: "listening",
      right: 33,
      rest: 90,
    });
  });

  it("counts gap sentences from Gap Guard and Sentence building", () => {
    const rows = [
      ...rounds(10, 2, { kind: "gap", game: "gap-guard" }),
      ...rounds(10, 3, { kind: "gap", game: "sentence-building", by: "build" }),
      ...ws("toBase", 20, 16),
    ];

    assert.deepEqual(weakWay(rows, NOW, ON), {
      way: "gap",
      right: 25,
      rest: 80,
    });
  });

  it("never makes gap sentences the weak way in a pack without Gap Guard's", () => {
    const rows = [
      ...rounds(20, 2, { kind: "gap", game: "sentence-building", by: "build" }),
      ...ws("toBase", 20, 16),
    ];

    assert.equal(weakWay(rows, NOW, { gaps: false }), null);
  });

  it("leaves out matching pairs, Typing race and flashcards", () => {
    const rows = [
      ...ws("toTarget", 20, 10),
      ...rounds(40, 40, { kind: "matchToBase", game: "matching-pairs" }),
      ...rounds(40, 40, { kind: "typing", game: "typing-race" }),
      ...rounds(40, 40, { kind: "toBase", game: "flashcards" }),
    ];

    assert.equal(weakWay(rows, NOW, ON), null);
  });

  it("reads the last 30 days only", () => {
    const old = { daysAgo: 31 };
    const rows = [
      ...ws("toTarget", 20, 10),
      ...ws("toBase", 10, 10),
      ...ws("toBase", 10, 10, old),
    ];

    assert.equal(weakWay(rows, NOW, ON), null);
    assert.equal(
      weakWay([...rows, ...ws("toBase", 10, 10, { daysAgo: 29 })], NOW, ON)
        ?.way,
      "toTarget",
    );
  });

  it("shows the biggest gap, and a tie in the table's order", () => {
    const rows = [
      ...ws("toTarget", 20, 10),
      ...ws("toBase", 20, 10),
      ...rounds(40, 40, { kind: "gap" }),
    ];

    assert.equal(weakWay(rows, NOW, ON)?.way, "toTarget");
    assert.equal(
      weakWay([...rows, ...ws("toBase", 20, 0)], NOW, ON)?.way,
      "toBase",
    );
  });

  it("keeps a tie in the table's order when floating point splits it", () => {
    // Both gaps are 0.45: 35/70 - 1/20 and 33/60 - 3/30.
    const rows = [
      ...ws("toTarget", 20, 1),
      ...ws("toBase", 30, 3),
      ...rounds(40, 32, { kind: "gap" }),
    ];

    assert.equal(weakWay(rows, NOW, ON)?.way, "toTarget");
  });

  /** `n` items, `ids` `<tag>0`…, answered once each `by` in `game`, `right` of them right. */
  const each = (
    tag: string,
    n: number,
    right: number,
    game: string,
    by: AnswerBy | null,
  ) =>
    Array.from({ length: n }, (_, i) =>
      rounds(1, i < right ? 1 : 0, {
        kind: "toTarget",
        game,
        by,
        item: `${tag}${String(i)}`,
      }),
    ).flat();

  it("is typing when typed trails picked by 20 points on the same items", () => {
    const rows = [
      ...each("w", 10, 5, "word-strike", "type"),
      ...each("w", 10, 9, "multiple-choice", null),
      // Typed only, or picked only: not compared.
      ...each("typed", 10, 0, "word-strike", "type"),
      ...each("picked", 10, 10, "listening", "pick"),
    ];

    assert.deepEqual(weakWay(rows, NOW, ON), {
      way: "typing",
      right: 50,
      rest: 90,
    });
  });

  it("needs 10 items answered both ways, and 20 points", () => {
    assert.equal(
      weakWay(
        [
          ...each("w", 9, 0, "word-strike", "type"),
          ...each("w", 9, 9, "multiple-choice", null),
        ],
        NOW,
        ON,
      ),
      null,
    );
    assert.equal(
      weakWay(
        [
          ...each("w", 10, 8, "word-strike", "type"),
          ...each("w", 10, 9, "word-strike", "pick"),
        ],
        NOW,
        ON,
      ),
      null,
    );
    assert.equal(
      weakWay(
        [
          ...each("w", 10, 7, "word-strike", "type"),
          ...each("w", 10, 9, "word-strike", "pick"),
        ],
        NOW,
        ON,
      )?.way,
      "typing",
    );
  });

  it("leaves out a Word Strike duel with no answer_by", () => {
    const rows = [
      ...each("w", 10, 0, "word-strike", null),
      ...each("w", 10, 10, "multiple-choice", null),
    ];

    assert.equal(weakWay(rows, NOW, ON), null);
  });
});
