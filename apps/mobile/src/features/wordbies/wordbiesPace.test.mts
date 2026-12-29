/**
 * Unit tests that a Wordbies run goes at one pace at every window size
 * (#1541): when each Wordbie sets off and how long its walk takes decide the
 * score, so a desktop's scene may change only how they are drawn.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { WORDBIES } from "@fluency-arcade/core/config/game";
import {
  initialWordbies,
  spawnDue,
  type WordbiesAction,
  wordbiesReducer,
} from "@fluency-arcade/core/features/wordbies/wordbies";
import { wordbiesMode } from "@fluency-arcade/core/features/wordbies/wordbiesMode";
import type { Difficulty, Round } from "@fluency-arcade/core/game/types";

import { boardRoom, wideSize } from "../../lib/wideSize.ts";
import { roomOf, wideLook } from "./wordbiesLayout.ts";

const ROUND: Round = {
  itemId: "night",
  promptId: "night",
  promptKind: "toTarget",
  tier: 1,
  prompt: { text: "night", lang: "en", dir: "ltr" },
  accepted: ["밤"],
  reveal: { text: "밤", lang: "ko", dir: "ltr" },
  answerLang: { code: "ko", dir: "ltr", script: "hangul", name: "Korean" },
};

/** The run clock's beat, and how far along its walk each Wordbie is knocked out: late, so the scene is as full as it gets. */
const BEAT_MS = 50;
const KNOCKED_AT = 0.9;

/** A wave past every time's floor, where Wordbies are closest together. */
const LAST_WAVE = 14;

/** The room a desktop's scene sends in a window this size, its scene `sceneHeight` tall. */
function roomIn(width: number, height: number, sceneHeight: number) {
  const wide = wideSize(width, height);

  assert.ok(wide);

  const scene = { width: boardRoom(wide) * wide.s, height: sceneHeight };

  return roomOf(wideLook(wide.s, width, scene), scene);
}

/** When each Wordbie sets off and how long it walks, with every one knocked out just before it reaches Stik. */
function pace(difficulty: Difficulty, room: WordbiesAction | null) {
  let at = 0;
  let state = wordbiesReducer(initialWordbies(), {
    type: "countdown",
    mode: wordbiesMode(difficulty),
  });
  const seen: [number, number][] = [];
  const send = (action: WordbiesAction) => {
    state = wordbiesReducer(state, action);
  };

  if (room) {
    send(room);
  }

  send({ type: "start", at });

  while (state.wave <= LAST_WAVE) {
    at += BEAT_MS;
    send({ type: "clock", at });

    const late = state.walking.find(
      (w) => at - w.spawnAt >= KNOCKED_AT * w.walkMs,
    );

    if (late) {
      send({ type: "answer", hit: late.id, given: "밤", at });
    }

    if (spawnDue(state, at)) {
      send({ type: "spawn", round: ROUND, at });
      seen.push([at, state.walking.at(-1)?.walkMs ?? 0]);
    }
  }

  assert.equal(state.hearts, WORDBIES.hearts);

  return seen;
}

/** Windows at both ends of each layout: just wide enough for one, tablets held each way, laptops and big screens. */
const WINDOWS = [
  [600, 700],
  [620, 900],
  [640, 480],
  [673, 1000],
  [740, 960],
  [768, 1024],
  [1024, 768],
  [1199, 1600],
  [1200, 600],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
] as const;

describe("a run's pace", () => {
  for (const difficulty of ["easy", "normal", "hard"] as const) {
    it(`is the same in every desktop window, as with no scene to hold a Wordbie back (${difficulty})`, () => {
      const free = pace(difficulty, null);

      assert.ok(free.length > 200);

      for (const [width, height] of WINDOWS) {
        for (const sceneHeight of [180, height / 2, height]) {
          assert.deepEqual(
            pace(difficulty, {
              type: "room",
              ...roomIn(width, height, sceneHeight),
            }),
            free,
            `${width} by ${height}, scene ${sceneHeight} tall`,
          );
        }
      }
    });
  }
});
