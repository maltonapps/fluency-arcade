/**
 * Unit tests that a Road signs run goes at one pace at every window size
 * (#1543): how long a sign can be read and how long there is to answer decide
 * the score, so a desktop's scene may change only how they are drawn.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  initialRoadSigns,
  roadSignsReducer,
} from "@fluency-arcade/core/features/road-signs/roadSigns";
import { startSignDraw } from "@fluency-arcade/core/features/road-signs/signRounds";
import type { Difficulty } from "@fluency-arcade/core/game/types";
import { loadPack } from "@fluency-arcade/core/packs/index";

import { textEms } from "../../lib/fitStep.ts";
import { wideSize } from "../../lib/wideSize.ts";
import {
  FROM_BOTTOM,
  roadLook,
  SIGN,
  signFont,
  signRide,
  signUpMs,
} from "./roadLayout.ts";

/** A phone, then every size step of a desktop, tall and low, up to a big screen. */
const WINDOWS = [
  [390, 844],
  [600, 800],
  [620, 500],
  [768, 1024],
  [1024, 768],
  [1280, 800],
  [1366, 608],
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
] as const;

const DIFFICULTIES: Difficulty[] = ["easy", "normal", "hard"];

/** How often the sign's place is read. */
const TICK_MS = 5;

/** How long `text`'s sign is whole on the road in a window, standing still. */
function readableMs(
  text: string,
  signMs: number,
  [width, height]: readonly [number, number],
) {
  const wide = wideSize(width, height);
  const scene = wide ? wide.inside * wide.s - 8 : width;
  const size = { width: scene, height: Math.max(218, height - 330) };
  const { art, s } = roadLook(size, wide, 1);
  const font = signFont(text, {
    width: scene / s,
    room: (size.height - FROM_BOTTOM.board * art) / s,
    fontScale: 1,
  });
  const board = (textEms(text) * font + 2 * (SIGN.padX + SIGN.border)) * s;
  const { ms, inputRange, across } = signRide(signMs);
  let seen = 0;

  for (let at = TICK_MS / 2; at < ms; at += TICK_MS) {
    const place = across[inputRange.findLastIndex((from) => from <= at / ms)];
    const left = place * scene + (scene - board) / 2;

    if (left >= 0 && left + board <= scene) {
      seen += TICK_MS;
    }
  }

  return seen;
}

/** Each sign's time on the road and the time to answer it, in a run with every one read right, past the shortest sign time. */
async function pace(difficulty: Difficulty) {
  const draw = startSignDraw(await loadPack("es-en"), difficulty, {
    book: null,
    level: 1,
  });
  const signs = draw.next();
  let state = roadSignsReducer(
    roadSignsReducer(initialRoadSigns(signs[0], null), { type: "countdown" }),
    { type: "go", signs, difficulty, at: 0 },
  );
  const seen: { text: string; signMs: number; answerMs: number }[] = [];

  for (let round = 0; round < 60; round++) {
    const { signMs } = state;
    const [{ prompt }] = state.signs;

    state.signs.forEach(() => {
      state = roadSignsReducer(state, { type: "passed", at: 0 });
    });
    state.signs.forEach((_, i) => {
      if (i > 0) {
        state = roadSignsReducer(state, { type: "answerNext", at: 0 });
      }

      seen.push({ text: prompt.text, signMs, answerMs: state.fuseMs });
      state = roadSignsReducer(state, {
        type: "pick",
        option: state.round.accepted[0],
        at: 0,
      });
    });
    state = roadSignsReducer(state, {
      type: "deal",
      signs: draw.next(),
      at: 0,
    });
  }

  return seen;
}

describe("a Road signs run's pace", () => {
  for (const difficulty of DIFFICULTIES) {
    it(`is the same in every window on ${difficulty}`, async () => {
      const seen = await pace(difficulty);
      const easy = difficulty === "easy";

      // From the first sign time to the shortest, 6 or 8 seconds to answer each.
      assert.equal(seen[0].signMs, easy ? 2200 : 1600);
      assert.equal(seen.at(-1)?.signMs, easy ? 550 : 400);
      assert.deepEqual(
        new Set(seen.map(({ answerMs }) => answerMs)),
        new Set([easy ? 8000 : 6000]),
      );

      for (const { text, signMs } of seen) {
        for (const window of WINDOWS) {
          assert.ok(
            Math.abs(readableMs(text, signMs, window) - signMs) <= TICK_MS,
            `${text} for ${String(signMs)} at ${window.join("x")}`,
          );
        }
      }
    });
  }

  it("takes a sign down just as its ride ends, HARD's second after the road is empty a moment", () => {
    assert.equal(signUpMs(1600, true), 2000);
    assert.equal(signUpMs(1600, true), signRide(1600).ms);
    assert.equal(signUpMs(1600, false), 2300);
  });
});
