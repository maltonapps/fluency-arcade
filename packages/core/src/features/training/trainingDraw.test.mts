/**
 * Unit tests for playing a training's set (#1436): each word asked once, no
 * hearts, and the end after the last one.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { duelReducer, type DuelState, initialDuel } from "../../game/duel.ts";
import { matchingPairsRules } from "../../game/minigames/matching-pairs/matchingPairsRounds.ts";
import { multipleChoiceRules } from "../../game/minigames/multiple-choice/multipleChoiceRounds.ts";
import { sameAnswer } from "../../game/minigames/shared/sameAnswer.ts";
import type { Reason, RoundRules } from "../../game/types.ts";
import { askableWords, loadPack } from "../../packs/index.ts";
import { trainingDraw, trainingSquares } from "./trainingDraw.ts";

const OPTS = { direction: "toTarget", difficulty: "normal" } as const;

const pack = await loadPack("es-en");
const ids = askableWords(pack)
  .reduce<ReturnType<typeof askableWords>>(
    (kept, w) =>
      kept.length < 14 && !kept.some((k) => sameAnswer(pack, k, w))
        ? [...kept, w]
        : kept,
    [],
  )
  .map((w) => w.id);

/** Plays a set to its end, each round ending as `outcome` says. */
function play(
  rules: RoundRules,
  itemIds: string[],
  outcome: (n: number) => Reason,
): DuelState {
  const draw = trainingDraw(pack, rules, OPTS, itemIds);
  let state = initialDuel(rules.sampleRound(pack, OPTS), {
    practice: true,
    training: itemIds,
    minigame: rules.id,
  });

  state = duelReducer(state, { type: "countdown" });
  state = duelReducer(state, { type: "start", round: draw.next(), at: 0 });

  for (let n = 0; n < 200 && state.phase !== "gameOver"; n++) {
    const reason = outcome(n);
    const at = (n + 1) * 1000;
    const { board, itemId } = state.round;
    const other = board?.pairs.find(
      (p) => p.itemId !== itemId && !board.locked.includes(p.itemId),
    );

    state = duelReducer(state, {
      type: "resolve",
      loser: reason === "correct" ? "rival" : "you",
      reason,
      given: reason === "wrong" ? other?.meaning.text : undefined,
      at,
    });

    state.animating.forEach(({ key }) => {
      state = duelReducer(state, { type: "pairDone", key });
    });

    if (state.phase !== "resolving") {
      continue;
    }

    if (state.outcome?.gameOver) {
      state = duelReducer(state, { type: "gameOver" });
      continue;
    }

    const last = state.rounds.at(-1);

    assert.ok(last);
    draw.settle?.(last.round, last.reason);
    state = duelReducer(state, { type: "next", round: draw.next(), at });
  }

  assert.equal(state.phase, "gameOver");

  return state;
}

const askedOf = (state: DuelState) => state.rounds.map((r) => r.round.itemId);

describe("a training's set", () => {
  it("asks each word once and ends after the last, whatever is missed", () => {
    const state = play(multipleChoiceRules, ids.slice(0, 7), () => "wrong");

    assert.deepEqual(askedOf(state).sort(), ids.slice(0, 7).sort());
    assert.equal(state.hearts.you, state.maxHearts);
    assert.equal(state.stage, 1);
  });

  it("deals Matching pairs' words over boards as even as they come", () => {
    const boards = new Map<string, number>();
    const state = play(matchingPairsRules, ids.slice(0, 13), () => "correct");

    state.rounds.forEach(({ round }) => {
      boards.set(round.board?.id ?? "", round.board?.pairs.length ?? 0);
    });

    assert.deepEqual([...boards.values()], [5, 4, 4]);
    assert.deepEqual(askedOf(state).sort(), ids.slice(0, 13).sort());
  });

  it("brings back the pairs left on a board that ran out of time", () => {
    const state = play(matchingPairsRules, ids.slice(0, 6), (n) =>
      n === 1 ? "timeout" : "correct",
    );

    assert.deepEqual(askedOf(state).sort(), ids.slice(0, 6).sort());
    assert.equal(state.rounds.filter((r) => r.reason === "correct").length, 5);
  });

  it("goes on after a wrong pair until it is paired right", () => {
    const state = play(matchingPairsRules, ids.slice(0, 5), (n) =>
      n === 0 ? "wrong" : "correct",
    );

    assert.equal(state.rounds.length, 6);
  });
});

describe("trainingSquares", () => {
  it("shows each word by the first answer it got, then the one asked now", () => {
    const state = play(matchingPairsRules, ids.slice(0, 5), (n) =>
      n === 0 ? "wrong" : "correct",
    );

    assert.deepEqual(trainingSquares(state), [
      "missed",
      "right",
      "right",
      "right",
      "right",
    ]);
    assert.deepEqual(
      trainingSquares({ ...state, phase: "playing", rounds: [] }),
      ["now", "toCome", "toCome", "toCome", "toCome"],
    );
  });
});
