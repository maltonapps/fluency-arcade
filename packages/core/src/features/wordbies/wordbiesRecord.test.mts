/**
 * Unit tests for what a Wordbies run sends to word history and lists as GOT
 * THROUGH and KNOCKED OUT.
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
import {
  gotThrough,
  knockedOut,
  wordbiesBest,
  wordbiesOffersBest,
  wordbiesRecord,
} from "./wordbiesRecord.ts";

const round = (id: string): Round => ({
  itemId: id,
  promptId: id,
  promptKind: "toBase",
  tier: 1,
  prompt: { text: id, lang: "ko", dir: "ltr" },
  accepted: [`${id}!`],
  reveal: { text: `${id}!`, lang: "en", dir: "ltr" },
  answerLang: { code: "en", dir: "ltr", script: "latin", name: "English" },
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

/** Wave 1's walk and spawn gap on NORMAL with TYPE. */
const { walkMs: WALK, spawnGapMs: GAP } = WORDBIES;

/** Started at 1 000 ms: a knockout of "moon" and "night" reaching Stik. */
const run = play(
  { type: "start", at: 1_000 },
  { type: "spawn", round: round("night"), at: 1_000 },
  { type: "spawn", round: round("moon"), at: 1_000 + GAP },
  { type: "answer", hit: 2, given: "moon!", at: 6_500 },
  { type: "clock", at: 1_000 + WALK },
);

describe("wordbiesRecord", () => {
  const record = wordbiesRecord("id-1", "ko-en", "toBase", run, 20_000);

  it("is a solo Word Strike duel in the run's direction, keeping no score of its own", () => {
    assert.equal(record.minigameId, "word-strike");
    assert.equal(record.direction, "toBase");
    assert.equal(record.mode, "solo");
    assert.equal(record.score, 0);
    assert.equal(record.durationMs, 19_000);
  });

  it("keeps the ANSWER BY the run was played with (#1210)", () => {
    const picked = play({ type: "start", at: 1_000 });

    assert.equal(record.answerBy, "type");
    assert.equal(
      wordbiesRecord(
        "id-2",
        "ko-en",
        "toBase",
        {
          ...picked,
          mode: { pace: "normal", answerBy: "pick", letters: false },
        },
        2_000,
      ).answerBy,
      "pick",
    );
  });

  it("keeps a knockout as right and a Wordbie that reached Stik as too slow", () => {
    assert.deepEqual(
      record.rounds.map((r) => [
        r.itemId,
        r.promptKind,
        r.outcome,
        r.given,
        r.answerMs,
        r.atMs,
      ]),
      [
        ["moon", "toBase", "correct", "moon!", 5_500 - GAP, 5_500],
        ["night", "toBase", "timeout", null, null, WALK],
      ],
    );
  });
});

describe("gotThrough", () => {
  it("lists the words that reached Stik, in the order they did", () => {
    assert.deepEqual(
      gotThrough(run).map((m) => m.round.itemId),
      ["night"],
    );
  });
});

describe("gotThrough with PICK", () => {
  it("lists a wrongly picked word too, where it cost the heart (#977)", () => {
    const picked = play(
      {
        type: "countdown",
        mode: { pace: "normal", answerBy: "pick", letters: false },
      },
      { type: "start", at: 1_000 },
      { type: "spawn", round: round("night"), at: 1_000 },
      { type: "answer", hit: null, given: "moon!", at: 2_000 },
    );

    assert.deepEqual(
      gotThrough(picked).map((m) => [m.round.itemId, m.reason, m.given]),
      [["night", "wrong", "moon!"]],
    );
  });
});

describe("knockedOut", () => {
  it("lists the words the player knocked out, in the order they did", () => {
    const more = wordbiesReducer(run, {
      type: "spawn",
      round: round("grave"),
      at: 1_000 + WALK,
    });
    const both = wordbiesReducer(more, {
      type: "answer",
      hit: 3,
      given: "grave!",
      at: 2_000 + WALK,
    });

    assert.deepEqual(
      knockedOut(both).map((r) => r.round.itemId),
      ["moon", "grave"],
    );
  });
});

describe("wordbiesOffersBest", () => {
  const over = (best: number | null, score: number): WordbiesState => ({
    ...initialWordbies(best),
    phase: "gameOver",
    score,
    beatsBest: best != null && score > best,
  });

  it("offers a finished run's new best", () => {
    assert.equal(wordbiesOffersBest(over(3, 5)), true);
  });

  it("offers any score while the account's best is unknown", () => {
    assert.equal(wordbiesOffersBest(over(null, 4)), true);
  });

  it("offers no score that isn't a new best, and no score of 0", () => {
    assert.equal(wordbiesOffersBest(over(5, 4)), false);
    assert.equal(wordbiesOffersBest(over(null, 0)), false);
  });

  it("offers nothing for a run left before game over", () => {
    assert.equal(
      wordbiesOffersBest({
        ...initialWordbies(null),
        phase: "playing",
        score: 6,
      }),
      false,
    );
  });
});

describe("an account's best", () => {
  it("reads the Wordbies best from the pack's best scores, 0 before a first run", () => {
    assert.equal(wordbiesBest({ wordbies: 12, "word-strike": 40 }), 12);
    assert.equal(wordbiesBest({ "word-strike": 40 }), 0);
  });
});
