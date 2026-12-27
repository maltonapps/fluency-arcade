/**
 * Unit tests for study mode's NEW WORDS (#764), MISSED (#925), TROUBLE
 * WORDS and LEARNING (#778), JUST MET and SOLID (#1040) sets.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { AnswerRow } from "../../game/fsrs/dueCards.ts";
import type { Reason } from "../../game/types.ts";
import type { LanguagePack } from "../../packs/types.ts";
import {
  focusSetOfParam,
  justMetStudyIds,
  lastGameStudyIds,
  learningStudyIds,
  missedStudyIds,
  newWordIds,
  solidStudyIds,
  troubleStudyIds,
} from "./studySets.ts";

const word = (id: string, tier: number, retired = false) => ({
  id,
  target: `t-${id}`,
  base: [`b-${id}`],
  tier,
  kind: "word",
  ...(retired ? { retired } : {}),
});
const pack = {
  meta: { id: "xx", target: { code: "xx" }, base: { code: "en" } },
  matching: {},
  words: [
    word("a", 1),
    word("b", 2),
    word("c", 3),
    word("d", 1, true),
    word("e", 1),
  ],
  gaps: [{ id: "g1", tests: "a", tier: 1 }],
  grammar: [{ id: "gr1", kind: "grammar", tier: 1 }],
  phrases: [{ id: "p1", kind: "phrase", target: "t-p1", base: ["b-p1"] }],
} as unknown as LanguagePack;

describe("newWordIds", () => {
  it("is the askable words up to the difficulty's tiers that were never answered", () => {
    assert.deepEqual(newWordIds(pack, new Set(["e"]), "normal"), ["a", "b"]);
  });

  it("takes every tier at HARD and the first at EASY", () => {
    assert.deepEqual(newWordIds(pack, new Set(), "hard"), ["a", "b", "c", "e"]);
    assert.deepEqual(newWordIds(pack, new Set(), "easy"), ["a", "e"]);
  });
});

describe("lastGameStudyIds", () => {
  it("is the words the game missed, wrong or timed out, in the order first missed", () => {
    assert.deepEqual(
      lastGameStudyIds(pack, [
        { itemId: "a", outcome: "correct" },
        { itemId: "c", outcome: "timeout" },
        { itemId: "e", outcome: "wrong" },
        { itemId: "c", outcome: "wrong" },
        { itemId: "gr1", outcome: "wrong" },
      ]),
      ["c", "e"],
    );
  });

  it("is empty for a game with nothing missed", () => {
    assert.deepEqual(
      lastGameStudyIds(pack, [{ itemId: "a", outcome: "correct" }]),
      [],
    );
  });
});

describe("missedStudyIds", () => {
  it("is each missed word and phrase once, in the order first missed", () => {
    assert.deepEqual(missedStudyIds(pack, ["c", "p1", "a", "c"]), [
      "c",
      "p1",
      "a",
    ]);
  });

  it("leaves out what a flashcard can't show: a grammar point, a Ticket office number, an unknown id", () => {
    assert.deepEqual(missedStudyIds(pack, ["gr1", "n-1545", "a", "zz"]), ["a"]);
  });

  it("keeps a retired word: it was just asked", () => {
    assert.deepEqual(missedStudyIds(pack, ["d"]), ["d"]);
  });
});

const NOW = new Date("2026-12-19T12:00:00Z");
const HOUR = 3_600_000;

/** An item's answers in Word Strike, oldest first, an hour apart and ending `endHoursAgo` ago. */
const answers = (
  itemId: string,
  outcomes: readonly Reason[],
  endHoursAgo = 1,
): AnswerRow[] =>
  outcomes.map((outcome, i) => ({
    answerBy: null,
    itemId,
    promptKind: "toBase",
    outcome,
    at: new Date(
      NOW.getTime() - (endHoursAgo + outcomes.length - 1 - i) * HOUR,
    ),
  }));

const R: Reason = "correct";
const W: Reason = "wrong";

describe("troubleStudyIds", () => {
  it("is every trouble word, worst share right first, with no top-5 cap", () => {
    const rows = [
      ...answers("a", [R, R, W, W]),
      ...answers("b", [W, W, W, W]),
      ...answers("c", [R, W, W, W]),
      ...answers("e", [R, R, R, W]),
      ...answers("p1", [W, R, W, W], 3),
      ...answers("d", [W, W, W, W], 5),
    ];

    assert.deepEqual(troubleStudyIds(pack, rows), ["b", "d", "c", "p1", "a"]);
  });

  it("is more than the Progress page's five when there are more", () => {
    const rows = ["a", "b", "c", "d", "e", "p1"].flatMap((id, i) =>
      answers(id, [W, W, W, W], i + 1),
    );

    assert.equal(troubleStudyIds(pack, rows).length, 6);
  });

  it("leaves out what a flashcard can't show: a grammar point, a Ticket office number, an unknown id", () => {
    const rows = [
      ...answers("gr1", [W, W, W, W]),
      ...answers("n-1545", [W, W, W, W]),
      ...answers("zz", [W, W, W, W]),
      ...answers("a", [W, W, W, W], 9),
    ];

    assert.deepEqual(troubleStudyIds(pack, rows), ["a"]);
  });

  it("is empty with no trouble words", () => {
    assert.deepEqual(troubleStudyIds(pack, answers("a", [R, R, R, R])), []);
  });
});

describe("learningStudyIds", () => {
  it("is the items the Wordbook labels LEARNING, soonest due first", () => {
    const rows = [
      // LEARNING: right three times, the latest an hour or a day ago.
      ...answers("a", [R, R, R], 1),
      ...answers("p1", [R, R, R], 30),
      // NEW: under three answers.
      ...answers("b", [R, R]),
      // DUE: missed a month ago.
      ...answers("c", [R, W, W], 24 * 30),
    ];

    assert.deepEqual(learningStudyIds(pack, rows, NOW), ["p1", "a"]);
  });

  it("leaves out what a flashcard can't show", () => {
    const rows = [
      ...answers("gr1", [R, R, R]),
      ...answers("n-1545", [R, R, R]),
      ...answers("e", [R, R, R]),
    ];

    assert.deepEqual(learningStudyIds(pack, rows, NOW), ["e"]);
  });

  it("is empty with nothing in learning", () => {
    assert.deepEqual(learningStudyIds(pack, [], NOW), []);
  });
});

describe("justMetStudyIds", () => {
  it("is the items the Wordbook labels NEW, most recently answered first", () => {
    const rows = [
      // NEW: answered once or twice.
      ...answers("a", [R], 5),
      ...answers("p1", [R, R], 2),
      ...answers("e", [R], 9),
      // LEARNING: right three times.
      ...answers("b", [R, R, R]),
      // DUE: missed a month ago.
      ...answers("c", [W], 24 * 30),
    ];

    assert.deepEqual(justMetStudyIds(pack, rows, NOW), ["p1", "a", "e"]);
  });

  it("leaves out what a flashcard can't show", () => {
    const rows = [
      ...answers("gr1", [R]),
      ...answers("n-1545", [R]),
      ...answers("e", [R]),
    ];

    assert.deepEqual(justMetStudyIds(pack, rows, NOW), ["e"]);
  });

  it("is empty with nothing met once or twice", () => {
    assert.deepEqual(justMetStudyIds(pack, [], NOW), []);
  });
});

const DAY = 24 * HOUR;

/** Right answers in Word Strike, one at each of `daysAgo` (oldest first): spaced out, they make a card SOLID. */
const spaced = (itemId: string, daysAgo: readonly number[]): AnswerRow[] =>
  daysAgo.map((d) => ({
    answerBy: null,
    itemId,
    promptKind: "toBase",
    outcome: R,
    at: new Date(NOW.getTime() - d * DAY),
  }));

describe("solidStudyIds", () => {
  it("is the items the Wordbook labels SOLID, most recently answered first", () => {
    const rows = [
      ...spaced("a", [60, 50, 30, 3]),
      ...spaced("p1", [60, 50, 30, 1]),
      ...spaced("e", [60, 50, 30, 5]),
      // LEARNING: right three times this week.
      ...answers("b", [R, R, R]),
      // NEW: answered once.
      ...answers("c", [R]),
    ];

    assert.deepEqual(solidStudyIds(pack, rows, NOW), ["p1", "a", "e"]);
  });

  it("leaves out what a flashcard can't show", () => {
    const rows = [
      ...spaced("gr1", [60, 50, 30, 1]),
      ...spaced("n-1545", [60, 50, 30, 1]),
      ...spaced("e", [60, 50, 30, 1]),
    ];

    assert.deepEqual(solidStudyIds(pack, rows, NOW), ["e"]);
  });

  it("is empty with nothing solid", () => {
    assert.deepEqual(solidStudyIds(pack, answers("a", [R, R, R]), NOW), []);
  });
});

describe("focusSetOfParam", () => {
  it("reads MIXED UP's and RIGHT BUT SLOW's `deck` params (#1213)", () => {
    assert.equal(focusSetOfParam("mixed"), "mixed");
    assert.equal(focusSetOfParam("slow"), "slow");
  });

  it("reads any other deck, or none, as neither", () => {
    assert.equal(focusSetOfParam("due"), null);
    assert.equal(focusSetOfParam(["mixed", "slow"]), null);
    assert.equal(focusSetOfParam(undefined), null);
  });
});
