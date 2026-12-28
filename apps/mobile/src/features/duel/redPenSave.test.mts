/**
 * Unit tests for what the app saves of a Red pen run (#1453): the run kept
 * as a Gap Guard duel answered by picking, its score offered as a best, and
 * a run left part way.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { redPenRecord } from "@fluency-arcade/core/features/red-pen/redPenRecord";
import {
  ALL_GOOD,
  buildPenRound,
  redPenGaps,
  wrongFillings,
} from "@fluency-arcade/core/features/red-pen/redPenRounds";
import {
  initialRedPen,
  type RedPenAction,
  redPenReducer,
  type RedPenState,
} from "@fluency-arcade/core/features/red-pen/redPenRun";
import { loadPack } from "@fluency-arcade/core/packs/index";

import { runSave } from "./runSave.ts";

const pack = await loadPack("ko-en");
const [a, b, c, d] = redPenGaps(pack)
  .slice(0, 4)
  .map((gap) =>
    buildPenRound(pack, gap, {
      filling: wrongFillings(gap)[0],
      mode: "normal",
    }),
  );

const START: RedPenAction[] = [
  { type: "countdown" },
  { type: "tick" },
  { type: "tick" },
  { type: "tick" },
  { type: "start", round: a, at: 1000 },
  { type: "tap", index: a.pen?.wrong?.index ?? -1, at: 3000 },
];
const OVER: RedPenAction[] = [
  ...START,
  { type: "next", round: b, at: 4000 },
  { type: "allGood", at: 5000 },
  { type: "next", round: c, at: 8000 },
  { type: "resolve", loser: "you", reason: "timeout", at: 26_000 },
  { type: "next", round: d, at: 29_000 },
  { type: "allGood", at: 30_000 },
  { type: "gameOver" },
];

const run = (actions: RedPenAction[], best: number | null) =>
  actions.reduce(redPenReducer, initialRedPen(a, best));
const saved = (state: RedPenState) =>
  runSave(state, redPenRecord("run-1", "ko-en", state, 40_000));

describe("a Red pen run's save", () => {
  it("keeps a finished run as a Gap Guard duel answered by picking, and offers its score as the best", () => {
    const state = run(OVER, 0);
    const save = saved(state);

    assert.equal(state.phase, "gameOver");
    assert.equal(save.record.minigameId, "gap-guard");
    assert.equal(save.record.answerBy, "pick");
    assert.equal(save.record.rounds.length, 4);
    assert.equal(save.record.rounds[1].given, ALL_GOOD);
    assert.ok(save.score > 0);
    assert.equal(save.score, state.score);
    assert.equal(save.offerBest, true);
  });

  it("marks a new best against the account's once it is read, part way through", () => {
    const state = run([...START, { type: "loadBest", best: 9999 }], null);

    assert.equal(state.best, 9999);
    assert.equal(state.step, "spot");
    assert.equal(
      saved(
        run(
          [
            ...OVER.slice(0, -1),
            { type: "loadBest", best: 9999 },
            { type: "gameOver" },
          ],
          null,
        ),
      ).offerBest,
      false,
    );
  });

  it("keeps the sentences answered in a run left part way, with no best", () => {
    const save = saved(run(START, 0));

    assert.equal(save.offerBest, false);
    assert.equal(save.record.rounds.length, 1);
  });
});
