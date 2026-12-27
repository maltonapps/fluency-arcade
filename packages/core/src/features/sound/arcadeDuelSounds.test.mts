/**
 * Unit tests for which sounds Dance-off and Ticket office play on top of a
 * duel's: the combo's climbing coin, Dance-off's record scratch and no fuse
 * ticks, and Ticket office's ding, stamps and station chime.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FUSE_SEGMENTS } from "../../config/game.ts";
import type { Outcome } from "../../game/types.ts";
import {
  type ArcadeSoundView,
  DANCE_OFF_DUEL_SOUNDS,
  danceOffSounds,
  type DuelSoundPicker,
  printSound,
  TICKET_OFFICE_DUEL_SOUNDS,
  ticketOfficeSounds,
} from "./arcadeDuelSounds.ts";

const view = (over: Partial<ArcadeSoundView> = {}): ArcadeSoundView => ({
  phase: "playing",
  count: 0,
  fxKey: 0,
  outcome: null,
  fuseLit: FUSE_SEGMENTS,
  result: null,
  combo: 0,
  comboLost: 0,
  ...over,
});

const outcome = (over: Partial<Outcome> = {}): Outcome => ({
  loser: "rival",
  reason: "correct",
  points: 10,
  stageCleared: false,
  comeback: false,
  gameOver: false,
  ...over,
});

const right = (combo: number, over: Partial<Outcome> = {}) =>
  view({ phase: "resolving", fxKey: 1, outcome: outcome(over), combo });

const miss = (comboLost: number) =>
  view({
    phase: "resolving",
    fxKey: 1,
    outcome: outcome({ loser: "you", reason: "wrong", points: 0 }),
    comboLost,
  });

/** What `pick` plays over a duel that shows everything one can: the countdown, each step of a combo, a comeback, a new stage, a lost combo, the fuse's last quarter, the next round and each end. */
const playedBy = (pick: DuelSoundPicker) => {
  const steps: [ArcadeSoundView, ArcadeSoundView][] = [
    [
      view({ phase: "countdown", count: 2 }),
      view({ phase: "countdown", count: 1 }),
    ],
    [view({ phase: "countdown", count: 1 }), view({ phase: "countdown" })],
    ...[1, 2, 3, 4].map((n): [ArcadeSoundView, ArcadeSoundView] => [
      view(),
      right(n),
    ]),
    [view(), right(1, { comeback: true })],
    [view(), right(1, { stageCleared: true })],
    [view(), miss(2)],
    [view({ fuseLit: 2 }), view({ fuseLit: 1 })],
    [right(1), view({ fxKey: 1 })],
    [view(), view({ phase: "gameOver", result: "win" })],
    [view(), view({ phase: "gameOver", result: "lose" })],
  ];

  return steps.flatMap(([prev, next]) => pick(prev, next));
};

describe("DANCE_OFF_DUEL_SOUNDS", () => {
  it("holds every sound Dance-off can play, and no others", () => {
    assert.deepEqual(
      new Set(DANCE_OFF_DUEL_SOUNDS),
      new Set(playedBy(danceOffSounds)),
    );
  });
});

describe("TICKET_OFFICE_DUEL_SOUNDS", () => {
  it("holds every sound Ticket office can play, the printer's tick included, and no others", () => {
    assert.deepEqual(
      new Set(TICKET_OFFICE_DUEL_SOUNDS),
      new Set([...playedBy(ticketOfficeSounds), printSound("", "0")]),
    );
  });
});

describe("danceOffSounds", () => {
  it("plays nothing on a first view", () => {
    assert.deepEqual(danceOffSounds(null, right(2)), []);
  });

  it("keeps the duel's countdown and end", () => {
    assert.deepEqual(
      danceOffSounds(
        view({ phase: "countdown", count: 1 }),
        view({ phase: "countdown", count: 0 }),
      ),
      ["go"],
    );
    assert.deepEqual(
      danceOffSounds(
        view({ phase: "resolving" }),
        view({ phase: "gameOver", result: "lose" }),
      ),
      ["lose"],
    );
  });

  it("raises the right answer's coin a step for each in a row", () => {
    assert.deepEqual(
      [1, 2, 3, 4, 5].map((combo) => danceOffSounds(view(), right(combo))),
      [["right"], ["rightX2"], ["rightX3"], ["rightX4"], ["rightX4"]],
    );
  });

  it("keeps STAGE and COMEBACK over the combo's coin", () => {
    assert.deepEqual(danceOffSounds(view(), right(3, { stageCleared: true })), [
      "stageClear",
    ]);
    assert.deepEqual(danceOffSounds(view(), right(3, { comeback: true })), [
      "comeback",
    ]);
  });

  it("scratches the record when a miss breaks a combo of two or more", () => {
    assert.deepEqual(danceOffSounds(view(), miss(2)), [
      "heartBreak",
      "scratch",
    ]);
    assert.deepEqual(danceOffSounds(view(), miss(1)), ["heartBreak"]);
    assert.deepEqual(danceOffSounds(view(), miss(0)), ["heartBreak"]);
  });

  it("never ticks: the last pips flash instead, as ticks would fight the drum loop", () => {
    const ticks = [6, 5, 4, 3, 2, 1].map((fuseLit) =>
      danceOffSounds(view({ fuseLit: fuseLit + 1 }), view({ fuseLit })),
    );

    assert.deepEqual(ticks, [[], [], [], [], [], []]);
  });
});

describe("ticketOfficeSounds", () => {
  it("plays nothing on a first view", () => {
    assert.deepEqual(ticketOfficeSounds(null, right(1)), []);
  });

  it("stamps PAID before the combo's coin, a step higher each in a row", () => {
    assert.deepEqual(
      [1, 2, 3, 4, 5].map((combo) => ticketOfficeSounds(view(), right(combo))),
      [["paid"], ["paidX2"], ["paidX3"], ["paidX4"], ["paidX4"]],
    );
  });

  it("stamps a comeback's PAID too, its coin up the combo", () => {
    assert.deepEqual(ticketOfficeSounds(view(), right(2, { comeback: true })), [
      "paidX2",
    ]);
  });

  it("stamps VOID before the heart breaks, on a wrong answer or out of patience", () => {
    assert.deepEqual(ticketOfficeSounds(view(), miss(3)), ["voided"]);
    assert.deepEqual(
      ticketOfficeSounds(
        view(),
        view({
          phase: "resolving",
          fxKey: 1,
          outcome: outcome({ loser: "you", reason: "timeout", points: 0 }),
        }),
      ),
      ["voided"],
    );
  });

  it("stamps, then chimes for RUSH HOUR in place of the stage sound", () => {
    assert.deepEqual(
      ticketOfficeSounds(view(), right(3, { stageCleared: true })),
      ["rushHour"],
    );
  });

  it("dings as the next traveller steps up, but not for the first at GO", () => {
    assert.deepEqual(
      ticketOfficeSounds(
        view({ phase: "resolving", fxKey: 1 }),
        view({ fxKey: 1 }),
      ),
      ["ding"],
    );
    assert.deepEqual(
      ticketOfficeSounds(view({ phase: "countdown", count: 0 }), view()),
      [],
    );
  });

  it("keeps the patience's ticks in its last quarter", () => {
    assert.deepEqual(
      ticketOfficeSounds(view({ fuseLit: 5 }), view({ fuseLit: 4 })),
      ["tick"],
    );
  });
});

describe("printSound", () => {
  it("ticks the printer for each digit typed", () => {
    assert.equal(printSound("", "0"), "printTick");
    assert.equal(printSound("08", "084"), "printTick");
  });

  it("is silent as digits are taken back or stay the same", () => {
    assert.equal(printSound("084", "08"), null);
    assert.equal(printSound("08", "08"), null);
  });
});
