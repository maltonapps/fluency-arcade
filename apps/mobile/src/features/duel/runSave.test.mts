/**
 * Unit tests for what the app saves of an arcade run that plays by the
 * duel's rules, with a Road signs run (#1452): the run kept as a Word Strike
 * duel, its score offered as a best, and a run left part way.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  initialRoadSigns,
  type RoadSignsAction,
  roadSignsReducer,
  type RoadSignsState,
} from "@fluency-arcade/core/features/road-signs/roadSigns";
import { roadSignsRecord } from "@fluency-arcade/core/features/road-signs/roadSignsRecord";
import { signRound } from "@fluency-arcade/core/features/road-signs/signRounds";
import { askableWords, loadPack } from "@fluency-arcade/core/packs/index";

import { runSave } from "./runSave.ts";

const pack = await loadPack("ko-en");
const [a, b, c, d] = askableWords(pack)
  .slice(0, 4)
  .map((word) => signRound(pack, word, null));

const START: RoadSignsAction[] = [
  { type: "countdown" },
  { type: "tick" },
  { type: "tick" },
  { type: "tick" },
  { type: "go", signs: [a], difficulty: "normal", at: 1000 },
  { type: "passed", at: 3000 },
  { type: "pick", option: a.reveal.text, at: 4000 },
];
const missed = (sign: typeof a, at: number): RoadSignsAction[] => [
  { type: "deal", signs: [sign], at },
  { type: "passed", at: at + 2000 },
  { type: "resolve", loser: "you", reason: "timeout", at: at + 8000 },
];
const OVER: RoadSignsAction[] = [
  ...START,
  ...missed(b, 10_000),
  ...missed(c, 20_000),
  ...missed(d, 30_000),
  { type: "gameOver" },
];

const run = (actions: RoadSignsAction[], best: number | null) =>
  actions.reduce(roadSignsReducer, initialRoadSigns(a, best));
const saved = (state: RoadSignsState) =>
  runSave(state, roadSignsRecord("run-1", "ko-en", state, 40_000));

describe("runSave", () => {
  it("keeps a finished run as a Word Strike duel of every sign and offers its score as the best", () => {
    const state = run(OVER, 0);
    const save = saved(state);

    assert.equal(state.phase, "gameOver");
    assert.ok(save.score > 0);
    assert.equal(save.score, state.score);
    assert.equal(save.offerBest, true);
    assert.equal(save.startedAt, 1000);
    assert.equal(save.record.minigameId, "word-strike");
    assert.equal(save.record.score, 0);
    assert.equal(save.record.rounds.length, 4);
  });

  it("reads the account's misses of the missed words before it is sent, for Stik's tip", () => {
    assert.deepEqual(saved(run(OVER, 0)).readFirst, [
      b.itemId,
      c.itemId,
      d.itemId,
    ]);
  });

  it("offers no best under the account's, and any score while that isn't read", () => {
    assert.equal(saved(run(OVER, 9999)).offerBest, false);
    assert.equal(saved(run(OVER, null)).offerBest, true);
  });

  it("keeps the signs answered in a run left part way, with no best", () => {
    const save = saved(run(START, 0));

    assert.equal(save.offerBest, false);
    assert.deepEqual(save.readFirst, []);
    assert.equal(save.record.rounds.length, 1);
  });
});
