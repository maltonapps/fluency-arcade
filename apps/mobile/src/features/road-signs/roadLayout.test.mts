/**
 * Unit tests for Road signs' scene in the app (#1452): its art's size, a
 * sign's ride, its word's size with every pack's words, and how Stik rides.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { signRound } from "@fluency-arcade/core/features/road-signs/signRounds";
import {
  askableWords,
  listPacks,
  loadPack,
} from "@fluency-arcade/core/packs/index";

import { wideSize } from "../../lib/wideSize.ts";
import {
  artSize,
  copiesFor,
  rideOf,
  riderLeft,
  roadLook,
  roadLoopMs,
  signFont,
  signRide,
} from "./roadLayout.ts";

describe("artSize", () => {
  it("is as big as the scene's width and height leave room for, from 2 to 4 points", () => {
    assert.equal(artSize({ width: 320, height: 400, scale: 1 }), 3);
    assert.equal(artSize({ width: 390, height: 218, scale: 1 }), 2);
    assert.equal(artSize({ width: 712, height: 800, scale: 1 }), 4);
    assert.equal(artSize({ width: 200, height: 100, scale: 1 }), 2);
  });

  it("is a whole number of device pixels at every density", () => {
    // 4 points are 10.5 device pixels at 2.625: 10.
    assert.equal(
      artSize({ width: 411, height: 500, scale: 2.625 }),
      10 / 2.625,
    );
    // 3.2 points are 10.8 at 3.375: 10.
    assert.equal(
      artSize({ width: 320, height: 500, scale: 3.375 }),
      10 / 3.375,
    );
  });
});

describe("roadLook", () => {
  it("draws a desktop's art in whole pixels, as the website, and its signs at the window's step", () => {
    const size = { width: 1224, height: 340 };

    // 230 over 54 is 4.3; 180 over 54 is 3.3.
    assert.deepEqual(roadLook(size, wideSize(1280, 800), 2), {
      art: 4,
      s: 1.2,
    });
    assert.deepEqual(
      roadLook({ ...size, height: 290 }, wideSize(1366, 608), 2),
      { art: 3, s: 1 },
    );
  });

  it("is a phone's art at its density, and its sizes as they are", () => {
    const size = { width: 390, height: 400 };

    assert.deepEqual(roadLook(size, null, 2), {
      art: artSize({ ...size, scale: 2 }),
      s: 1,
    });
  });
});

describe("signRide", () => {
  const { ms, inputRange, across, shown } = signRide(1600);
  /** What the sign's clock reads at `at` ms, between its jumps. */
  const read = (values: readonly number[], at: number) =>
    values[inputRange.findLastIndex((from) => from <= at / ms)];

  it("rides in from the right in two steps, stands for the sign time and leaves to the left in two", () => {
    assert.equal(ms, 2000);
    assert.deepEqual(
      [50, 150, 250, 1750, 1850, 1950].map((at) => read(across, at)),
      [1, 0.5, 0, 0, -0.5, -1],
    );
  });

  it("only shows for the sign time when it can't move (Reduce Motion)", () => {
    assert.deepEqual(
      [50, 150, 250, 1750, 1850, 1950].map((at) => read(shown, at)),
      [0, 0, 1, 1, 0, 0],
    );
  });
});

describe("signFont", () => {
  const phone = { width: 390, room: 200, fontScale: 1 };

  it("is full size for a word that fits the board, and smaller past the scene's width", () => {
    assert.equal(signFont("casa", phone), 38);
    assert.ok(signFont("el billete de ida y vuelta", phone) < 30);
  });

  it("is smaller where a short scene leaves the board little height for a big text size", () => {
    assert.ok(signFont("casa", { ...phone, room: 60, fontScale: 2 }) < 38);
  });

  it("keeps every pack's words on one line of a 320-point phone's sign, none under 14", async () => {
    for (const { id } of listPacks()) {
      const pack = await loadPack(id);

      for (const word of askableWords(pack)) {
        const { text } = signRound(pack, word, null).prompt;
        const font = signFont(text, { width: 320, room: 110, fontScale: 1 });

        assert.ok(font >= 14, `${id} ${text} ${String(font)}`);
      }
    }
  });
});

describe("signFont on a desktop", () => {
  it("sets every pack's words at 26 or more, before the step, on one line from 600 wide", async () => {
    const scene = { width: 552, room: 88, fontScale: 1 };

    assert.equal(signFont("casa", scene), 38);

    for (const { id } of listPacks()) {
      const pack = await loadPack(id);

      for (const word of askableWords(pack)) {
        const { text } = signRound(pack, word, null).prompt;

        assert.ok(signFont(text, scene) >= 26, `${id} ${text}`);
      }
    }
  });
});

describe("riderLeft", () => {
  it("puts Stik a third of the way along, never off the left edge, on a whole art pixel", () => {
    // 720 / 3 is 240, less half of Stik's 64 art pixels at 4 points.
    assert.equal(riderLeft(720, 4), 112);
    assert.equal(riderLeft(320, 3), 12);
    // Two art pixels at least.
    assert.equal(riderLeft(200, 4), 8);
  });
});

describe("copiesFor", () => {
  it("covers the scene with one picture's width to scroll by", () => {
    assert.equal(copiesFor(390, 96 * 3), 3);
    assert.equal(copiesFor(0, 96), 1);
  });
});

describe("roadLoopMs", () => {
  it("runs the road faster as the sign time shortens", () => {
    assert.equal(roadLoopMs(1600, "normal"), 640);
    assert.equal(roadLoopMs(800, "normal"), 320);
    assert.equal(roadLoopMs(2200, "easy"), 640);
  });
});

describe("rideOf", () => {
  const outcome = {
    loser: "rival",
    reason: "correct",
    gameOver: false,
  } as const;
  const miss = { loser: "you", reason: "wrong", gameOver: false } as const;

  it("parks Stik before GO, then he rides, wheelies when right, wobbles on a miss and stops on the last", () => {
    assert.equal(rideOf({ phase: "idle", outcome: null }), "parked");
    assert.equal(rideOf({ phase: "countdown", outcome: null }), "parked");
    assert.equal(rideOf({ phase: "playing", outcome: null }), "ride");
    assert.equal(rideOf({ phase: "resolving", outcome }), "wheelie");
    assert.equal(rideOf({ phase: "resolving", outcome: miss }), "wobble");
    assert.equal(
      rideOf({ phase: "resolving", outcome: { ...miss, gameOver: true } }),
      "stopped",
    );
  });
});
