/**
 * Unit tests for the fuse rules: each minigame's own start, solo's speed-up
 * per stage, and the floors none of them go below.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  boardFuseMs,
  type DanceFuse,
  FUSE,
  fuseForStage,
  MATCH,
  type NumbersFuse,
  RULES,
} from "../config/game.ts";
import { duelReducer, type DuelState, initialDuel } from "./duel.ts";
import {
  MINIGAME_PROMPT_KINDS,
  type MinigameId,
  type RoundMinigameId,
} from "./minigames/shared/ids.ts";
import type { Difficulty, Round } from "./types.ts";

/** Every minigame dealt in rounds; Typing race runs one clock instead of a fuse. */
const GAMES = (Object.keys(MINIGAME_PROMPT_KINDS) as MinigameId[]).filter(
  (game): game is RoundMinigameId => game !== "typing-race",
);

describe("the fuse table", () => {
  it("gives every minigame a start and a floor", () => {
    for (const game of GAMES) {
      const { soloStartMs, floorMs } = FUSE[game];

      assert.ok(floorMs > 0, game);
      assert.ok(soloStartMs > floorMs, game);
    }
  });

  it("fits each game's time to answer: Sentence building longest of the word games", () => {
    const start = (game: RoundMinigameId) => FUSE[game].soloStartMs;

    // Ticket office's digits are heard before they are typed, so it gets longer (#867).
    for (const game of GAMES.filter((g) => g !== "numbers")) {
      assert.ok(start("sentence-building") >= start(game), game);
    }
  });
});

describe("a solo duel's fuse", () => {
  it("starts at the game's own start", () => {
    for (const game of GAMES) {
      assert.equal(fuseForStage(game, 1), FUSE[game].soloStartMs, game);
    }
  });

  it("shortens by one step each stage, from that game's start", () => {
    for (const game of GAMES) {
      assert.equal(
        fuseForStage(game, 2),
        FUSE[game].soloStartMs - RULES.fuseStepMs,
        game,
      );
    }
  });

  it("never goes below the game's floor", () => {
    for (const game of GAMES) {
      assert.equal(fuseForStage(game, 99), FUSE[game].floorMs, game);
    }
  });
});

describe("Dance-off's round time", () => {
  it("is set by what is answered, at NORMAL: words picked, sentences built", () => {
    const times = (fuse: DanceFuse) => [
      fuseForStage(fuse, 1),
      fuseForStage(fuse, 2),
      fuseForStage(fuse, 99),
    ];

    assert.deepEqual(times("words-pick"), [8_000, 7_000, 4_000]);
    assert.deepEqual(times("sentences-build"), [16_000, 15_000, 9_000]);
  });
});

describe("Ticket office's round time", () => {
  it("is set by ANSWER BY, before the difficulty: typed 16s down to 8s, picked 8s down to 3s", () => {
    const times = (fuse: NumbersFuse) => [
      fuseForStage(fuse, 1),
      fuseForStage(fuse, 2),
      fuseForStage(fuse, 99),
    ];

    assert.deepEqual(times("numbers-type"), [16_000, 15_000, 8_000]);
    assert.deepEqual(times("numbers-pick"), [8_000, 7_000, 3_000]);
  });

  it("is scaled by the difficulty: EASY + TYPE starts at 21.6s, HARD + TYPE at 12s", () => {
    assert.equal(fuseForStage("numbers-type", 1, "easy"), 21_600);
    assert.equal(fuseForStage("numbers-type", 1, "hard"), 12_000);
  });
});

describe("difficulty's time", () => {
  it("gives EASY 1.35 and HARD 0.75 of NORMAL's start, step and floor", () => {
    const times = (difficulty: Difficulty) => [
      fuseForStage("sentences-build", 1, difficulty),
      fuseForStage("sentences-build", 2, difficulty),
      fuseForStage("sentences-build", 99, difficulty),
    ];

    assert.deepEqual(times("easy"), [21_600, 20_250, 12_150]);
    assert.deepEqual(times("normal"), [16_000, 15_000, 9_000]);
    assert.deepEqual(times("hard"), [12_000, 11_250, 6_750]);
  });
});

describe("a Matching pairs board's fuse", () => {
  it("is worked out from its pairs and Matching pairs' own round time", () => {
    assert.equal(
      boardFuseMs(fuseForStage("matching-pairs", 1), MATCH.pairsPerBoard),
      FUSE["matching-pairs"].soloStartMs *
        MATCH.pairsPerBoard *
        MATCH.fuseShare,
    );
  });
});

const lang = { lang: "xx", dir: "ltr" as const };
const word: Round = {
  itemId: "w",
  promptId: "w",
  tier: 1,
  promptKind: "toTarget",
  prompt: { ...lang, text: "w" },
  accepted: ["w!"],
  reveal: { ...lang, text: "w!" },
  answerLang: { code: "xx", dir: "ltr", name: "Test", script: "latin" },
};

const right = (state: DuelState) =>
  duelReducer(state, {
    type: "resolve",
    loser: "rival",
    reason: "correct",
    at: 1,
  });

describe("the duel's fuse", () => {
  it("starts a solo duel at its game's start, and shortens from it when a stage clears", () => {
    const countdown = duelReducer(
      initialDuel(word, { minigame: "sentence-building" }),
      { type: "countdown" },
    );
    let state = duelReducer(countdown, { type: "start", round: word, at: 0 });

    assert.equal(state.fuseMs, fuseForStage("sentence-building", 1));

    for (let i = 0; i < RULES.startHearts; i++) {
      state = right(state);
      state = duelReducer(state, { type: "next", round: word, at: 2 + i });
    }

    assert.equal(state.stage, 2);
    assert.equal(state.fuseMs, fuseForStage("sentence-building", 2));
  });
});
