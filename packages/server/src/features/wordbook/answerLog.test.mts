/**
 * Unit tests for reading an account's packed round log. The database packs it
 * (`data/answerLogRead.ts`): `apps/api/tests/answerLogRead.test.mts` checks the
 * two against each other.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { answerLog, gameAnswers } from "./answerLog.ts";

const AT = new Date("2026-12-29T08:24:05.123Z");
const at = String(AT.getTime());

describe("answerLog", () => {
  const log = [
    {
      itemId: "a",
      answers: `toTarget correct again pick ${at} 1500,toTarget wrong - - ${at} 0`,
    },
    { itemId: "gone", answers: `toTarget correct - - ${at} 9` },
    { itemId: "b", answers: `gap timeout - - ${at}` },
  ];
  const { items, rows } = answerLog(log, new Set(["a", "b"]));

  it("has nothing for an account with no answers", () => {
    const none = answerLog([], new Set(["a"]));

    assert.deepEqual([...none.items], []);
    assert.deepEqual([...none.rows], []);
  });

  it("gives each item's answers together with every field, without the items the pack doesn't know", () => {
    assert.deepEqual(
      [...items],
      [
        [
          {
            itemId: "a",
            promptKind: "toTarget",
            outcome: "correct",
            rating: "again",
            answerBy: "pick",
            at: AT,
            answerMs: 1500,
          },
          {
            itemId: "a",
            promptKind: "toTarget",
            outcome: "wrong",
            rating: null,
            answerBy: null,
            at: AT,
            answerMs: 0,
          },
        ],
        [
          {
            itemId: "b",
            promptKind: "gap",
            outcome: "timeout",
            rating: null,
            answerBy: null,
            at: AT,
            answerMs: null,
          },
        ],
      ],
    );
  });

  it("can be gone through more than once", () => {
    assert.equal([...rows].length, 3);
    assert.deepEqual([...rows], [...items].flat());
  });
});

describe("gameAnswers", () => {
  const answer = `toTarget correct - - ${at} 9`;

  it("gives each answer its minigame", () => {
    assert.deepEqual(
      gameAnswers([
        { itemId: "a", game: "listening", answers: `${answer},${answer}` },
        { itemId: "a", game: "gap-guard", answers: answer },
      ]).map((a) => [a.itemId, a.game, a.outcome]),
      [
        ["a", "listening", "correct"],
        ["a", "listening", "correct"],
        ["a", "gap-guard", "correct"],
      ],
    );
  });
});
