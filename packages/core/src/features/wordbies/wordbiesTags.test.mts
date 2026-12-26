/**
 * Unit tests for how Wordbies' word tags stack: a level up from a close
 * neighbour's, never above the top level.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { WORDBIES } from "../../config/game.ts";
import type { Round } from "../../game/types.ts";
import {
  initialWordbies,
  type WordbiesAction,
  wordbiesReducer,
  type WordbiesState,
} from "./wordbies.ts";
import { wordbiesMode } from "./wordbiesMode.ts";
import { tagLevelAt } from "./wordbiesTags.ts";

const round = (id: string): Round => ({
  itemId: id,
  promptId: id,
  promptKind: "toTarget",
  tier: 1,
  prompt: { text: id, lang: "en", dir: "ltr" },
  accepted: [`${id}!`],
  reveal: { text: `${id}!`, lang: "ko", dir: "ltr" },
  answerLang: { code: "ko", dir: "ltr", script: "hangul", name: "Korean" },
});

const play = (...actions: WordbiesAction[]): WordbiesState =>
  actions.reduce(
    wordbiesReducer,
    // In the countdown, where GO can start the run.
    wordbiesReducer(initialWordbies(), {
      type: "countdown",
      mode: wordbiesMode("normal"),
    }),
  );

/** A run that started at 0 ms. */
const started: WordbiesAction[] = [{ type: "start", at: 0 }];

describe("tag levels", () => {
  const spawn = (id: string, at: number): WordbiesAction => ({
    type: "spawn",
    round: round(id),
    at,
  });

  /** A Wordbie already walking, its tag at `tagLevel`. */
  const walker = (
    id: number,
    spawnAt: number,
    tagLevel: number,
    walkMs = 14_000,
  ) => ({
    id,
    round: round(`w${id}`),
    spawnAt,
    walkMs,
    tagLevel,
    showsAnswer: true,
    fillsIn: true,
  });

  it("puts the first Wordbie's tag on the lowest level", () => {
    assert.equal(tagLevelAt([], 0, 14_000, WORDBIES.tagNear), 0);
    assert.equal(play(...started, spawn("night", 0)).walking[0]?.tagLevel, 0);
  });

  it("steps a tag one level up from a close neighbour's, and back down past it", () => {
    const s = play(
      ...started,
      spawn("night", 0),
      spawn("moon", WORDBIES.spawnGapMs),
      spawn("grave", 2 * WORDBIES.spawnGapMs),
    );

    assert.deepEqual(
      s.walking.map((w) => w.tagLevel),
      [0, 1, 0],
    );
  });

  it("steps up once more when it would still meet a third tag", () => {
    assert.equal(
      tagLevelAt(
        [walker(1, 0, 0), walker(2, 1_000, 1)],
        2_000,
        14_000,
        WORDBIES.tagNear,
      ),
      2,
    );
  });

  it("never goes above the top level", () => {
    const close = [walker(1, 0, 0), walker(2, 500, 1), walker(3, 1_000, 2)];

    assert.equal(
      tagLevelAt(close, 1_500, 14_000, WORDBIES.tagNear),
      WORDBIES.tagLevels - 1,
    );
  });

  it("stays on the lowest level when no neighbour comes close", () => {
    assert.equal(
      tagLevelAt([walker(1, 0, 0)], 6_000, 14_000, WORDBIES.tagNear),
      0,
    );
  });

  it("steps up from a slower Wordbie it will catch up with", () => {
    assert.equal(
      tagLevelAt([walker(1, 0, 0, 14_000)], 6_000, 6_000, WORDBIES.tagNear),
      1,
    );
  });
});
