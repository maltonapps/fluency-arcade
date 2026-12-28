/**
 * Unit tests for what an account's solo duel saves (ADR 0008).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { PlayedRound, Round } from "../../game/types.ts";
import { duelSave } from "./duelSave.ts";

const lang = { lang: "xx", dir: "ltr" as const };
const round = (itemId: string): Round => ({
  itemId,
  promptId: `${itemId}.toTarget`,
  tier: 1,
  promptKind: "toTarget",
  prompt: { ...lang, text: "cat" },
  accepted: ["gato"],
  reveal: { ...lang, text: "gato" },
  answerLang: { code: "xx", dir: "ltr", name: "Test", script: "latin" },
});
const played = (
  itemId: string,
  reason: PlayedRound["reason"],
): PlayedRound => ({
  round: round(itemId),
  reason,
  answerMs: reason === "timeout" ? null : 900,
  atMs: 1000,
  stage: 1,
});
const ROUNDS = [
  played("gato.cat", "correct"),
  played("perro.dog", "wrong"),
  played("pez.fish", "timeout"),
];
const over = {
  phase: "gameOver",
  score: 20,
  beatsBest: false,
  best: 500,
  dailyTotal: null,
  practice: false,
  training: null,
} as const;

describe("duelSave", () => {
  it("reads a finished duel's missed items before it is sent, in the order they were missed", () => {
    assert.deepEqual(duelSave({ ...over, rounds: ROUNDS }).readFirst, [
      "perro.dog",
      "pez.fish",
    ]);
  });

  it("reads nothing first for a duel with no miss, or one left before game over", () => {
    assert.deepEqual(
      duelSave({ ...over, rounds: [played("gato.cat", "correct")] }).readFirst,
      [],
    );
    assert.deepEqual(
      duelSave({ ...over, phase: "playing", rounds: ROUNDS }).readFirst,
      [],
    );
  });

  it("offers a finished duel's score as a best when it is a new best", () => {
    assert.equal(
      duelSave({ ...over, beatsBest: true, score: 510, rounds: ROUNDS })
        .offerBest,
      true,
    );
  });

  it("offers the score while the account's best is unknown: the server keeps the higher", () => {
    assert.equal(
      duelSave({ ...over, best: null, rounds: ROUNDS }).offerBest,
      true,
    );
  });

  it("offers no best below the known best, for no points, or for a duel left before game over", () => {
    assert.equal(duelSave({ ...over, rounds: ROUNDS }).offerBest, false);
    assert.equal(
      duelSave({ ...over, best: null, score: 0, rounds: ROUNDS }).offerBest,
      false,
    );
    assert.equal(
      duelSave({ ...over, phase: "resolving", beatsBest: true, rounds: ROUNDS })
        .offerBest,
      false,
    );
  });

  it("only sends a daily challenge: it keeps no best score and its end has no coach to read for", () => {
    assert.deepEqual(
      duelSave({ ...over, best: null, dailyTotal: 3, rounds: ROUNDS }),
      { readFirst: [], offerBest: false },
    );
  });

  it("offers no best for a practice duel, which keeps none, but still reads its misses first", () => {
    const save = duelSave({
      ...over,
      best: null,
      practice: true,
      rounds: ROUNDS,
    });

    assert.equal(save.offerBest, false);
    assert.deepEqual(save.readFirst, ["perro.dog", "pez.fish"]);
  });

  it("only sends a training's set: it has no best score and no coach (#1463)", () => {
    assert.deepEqual(
      duelSave({
        ...over,
        best: null,
        training: ["gato.cat", "perro.dog", "pez.fish"],
        rounds: ROUNDS,
      }),
      { readFirst: [], offerBest: false },
    );
  });
});
