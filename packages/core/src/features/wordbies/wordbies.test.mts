/**
 * Unit tests for a Wordbies run's rules: the waves, Wordbies arriving at
 * Stik, knockouts and their combo, the stun after a wrong answer, a Wordbie
 * close to Stik and pausing.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { WORDBIES } from "../../config/game.ts";
import type { Difficulty, Round } from "../../game/types.ts";
import {
  initialWordbies,
  spawnDue,
  walkedAt,
  type WordbiesAction,
  wordbiesReducer,
  type WordbiesState,
} from "./wordbies.ts";
import { inDanger } from "./wordbiesDanger.ts";
import { heldTag, hintLetters } from "./wordbiesHints.ts";
import { picksFor, struckAnswer } from "./wordbiesMatch.ts";
import { wordbiesMode } from "./wordbiesMode.ts";
import { waveOf } from "./wordbiesWaves.ts";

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

/** Wave 1's walk and spawn gap on NORMAL with TYPE. */
const { walkMs: WALK, spawnGapMs: GAP } = WORDBIES;

const play = (...actions: WordbiesAction[]): WordbiesState =>
  actions.reduce(wordbiesReducer, initialWordbies());

/** A run that started at 0 ms, through the countdown. */
const started: WordbiesAction[] = [
  { type: "countdown", mode: wordbiesMode("normal") },
  { type: "start", at: 0 },
];

describe("waveOf", () => {
  it("starts with 5 Wordbies walking 18 s, 4 s apart, on NORMAL with TYPE", () => {
    assert.deepEqual(waveOf(1, "normal", "type"), {
      size: 5,
      walkMs: 18_000,
      spawnGapMs: 4_000,
    });
  });

  it("sends 2 more each wave, walking 1 s faster and 0.2 s closer together", () => {
    assert.deepEqual(waveOf(3, "normal", "type"), {
      size: 9,
      walkMs: 16_000,
      spawnGapMs: 3_600,
    });
  });

  it("never walks faster than 8 s or arrives closer than 1.6 s apart", () => {
    assert.deepEqual(waveOf(20, "normal", "type"), {
      size: 43,
      walkMs: 8_000,
      spawnGapMs: 1_600,
    });
  });

  it("walks at 0.75 of TYPE's with PICK, floors too", () => {
    assert.deepEqual(waveOf(1, "normal", "pick"), {
      size: 5,
      walkMs: 13_500,
      spawnGapMs: 3_000,
    });
    assert.deepEqual(waveOf(20, "normal", "pick"), {
      size: 43,
      walkMs: 6_000,
      spawnGapMs: 1_200,
    });
  });

  it("gives EASY 1.35 and HARD 0.75 of NORMAL's walk, gap and floors, the same wave sizes", () => {
    assert.deepEqual(waveOf(1, "easy", "type"), {
      size: 5,
      walkMs: 24_300,
      spawnGapMs: 5_400,
    });
    assert.deepEqual(waveOf(3, "hard", "type"), {
      size: 9,
      walkMs: 12_000,
      spawnGapMs: 2_700,
    });
    assert.deepEqual(waveOf(20, "easy", "pick"), {
      size: 43,
      walkMs: 8_100,
      spawnGapMs: 1_620,
    });
  });

  it("starts and bottoms out at each difficulty's own times, as the ready screen plays it", () => {
    const times = (difficulty: Difficulty) => {
      const { pace, answerBy } = wordbiesMode(difficulty);

      return [1, 99].map((n) => {
        const { walkMs, spawnGapMs } = waveOf(n, pace, answerBy);

        return [walkMs, spawnGapMs];
      });
    };
    const typed = [
      [18_000, 4_000],
      [8_000, 1_600],
    ];

    assert.deepEqual(times("easy"), [
      [18_225, 4_050],
      [8_100, 1_620],
    ]);
    assert.deepEqual(times("normal"), typed);
    // HARD keeps NORMAL's pace and takes the letters away (#1252).
    assert.deepEqual(times("hard"), typed);
  });
});

describe("a run's difficulty and ANSWER BY", () => {
  it("set how fast its Wordbies walk and how far apart they set off", () => {
    const s = play(
      { type: "countdown", mode: wordbiesMode("easy") },
      { type: "start", at: 0 },
      { type: "spawn", round: round("night"), at: 0 },
      // Not yet due: wave 1's gap is 4.05 s on EASY with PICK.
      { type: "spawn", round: round("rain"), at: 4_049 },
    );

    assert.deepEqual(
      s.walking.map((w) => w.walkMs),
      [18_225],
    );
    assert.equal(s.nextSpawnAt, 4_050);
  });
});

describe("Wordbies reaching Stik", () => {
  it("takes one heart and records the item as too slow", () => {
    const s = play(
      ...started,
      { type: "spawn", round: round("night"), at: 0 },
      { type: "clock", at: WALK },
    );

    assert.equal(s.hearts, WORDBIES.hearts - 1);
    assert.deepEqual(s.walking, []);
    assert.equal(s.rounds.length, 1);
    assert.equal(s.rounds[0]?.reason, "timeout");
    assert.equal(s.rounds[0]?.round.itemId, "night");
    assert.equal(s.rounds[0]?.answerMs, null);
    assert.equal(s.rounds[0]?.atMs, WALK);
  });

  it("holds it where it reached Stik while its miss tag shows, then clears it", () => {
    const reached = [
      ...started,
      { type: "spawn", round: round("night"), at: 0 },
      { type: "clock", at: WALK + 50 },
    ] satisfies WordbiesAction[];

    assert.deepEqual(
      play(...reached).reached.map((r) => [r.wordbie.round.itemId, r.at]),
      [["night", WALK]],
    );
    assert.equal(
      play(...reached, { type: "clock", at: WALK + WORDBIES.missTagMs - 1 })
        .reached.length,
      1,
    );
    assert.equal(
      play(...reached, { type: "clock", at: WALK + WORDBIES.missTagMs }).reached
        .length,
      0,
    );
  });

  it("is still walking just before its walk is over", () => {
    const s = play(
      ...started,
      { type: "spawn", round: round("night"), at: 0 },
      { type: "clock", at: WALK - 1 },
    );

    assert.equal(s.hearts, WORDBIES.hearts);
    assert.equal(s.walking.length, 1);
  });

  it("ends the run at 0 hearts, leaving the rest unrecorded", () => {
    const s = play(
      ...started,
      ...["a", "b", "c", "d"].map((id, i) => ({
        type: "spawn" as const,
        round: round(id),
        at: i * WORDBIES.spawnGapMs,
      })),
      { type: "clock", at: 2 * WORDBIES.spawnGapMs + WORDBIES.walkMs },
    );

    assert.equal(s.phase, "gameOver");
    assert.equal(s.hearts, 0);
    assert.deepEqual(
      s.rounds.map((r) => r.round.itemId),
      ["a", "b", "c"],
    );
  });
});

describe("answering", () => {
  const two: WordbiesAction[] = [
    ...started,
    { type: "spawn", round: round("night"), at: 0 },
    { type: "spawn", round: round("moon"), at: GAP },
  ];

  it("knocks out the Wordbie it hits, scoring 1 and recording a right answer", () => {
    const s = play(...two, {
      type: "answer",
      hit: 2,
      given: "moon!",
      at: 5_000,
    });

    assert.equal(s.score, 1);
    assert.deepEqual(
      s.walking.map((w) => w.round.itemId),
      ["night"],
    );
    assert.deepEqual(
      s.fallen.map((f) => [f.wordbie.round.itemId, f.at]),
      [["moon", 5_000]],
    );
    assert.equal(s.rounds[0]?.reason, "correct");
    assert.equal(s.rounds[0]?.given, "moon!");
    assert.equal(s.rounds[0]?.answerMs, 5_000 - GAP);
    assert.equal(s.rounds[0]?.atMs, 5_000);
  });

  it("locks the input for the stun after a wrong answer, costing no heart", () => {
    const s = play(...two, {
      type: "answer",
      hit: null,
      given: "x",
      at: 5_000,
    });

    assert.equal(s.stunUntil, 5_000 + WORDBIES.stunMs);
    assert.equal(s.hearts, WORDBIES.hearts);
    assert.deepEqual(s.rounds, []);
  });

  it("ignores answers while stunned, and takes them again once it is over", () => {
    const stunned = [
      ...two,
      { type: "answer", hit: null, given: "x", at: 5_000 },
    ] satisfies WordbiesAction[];

    assert.equal(
      play(...stunned, { type: "answer", hit: 1, given: "night!", at: 5_499 })
        .score,
      0,
    );
    assert.equal(
      play(...stunned, { type: "answer", hit: 1, given: "night!", at: 5_500 })
        .score,
      1,
    );
  });

  it("keeps a wrong answer struck for the stun, then lets it go (round 68)", () => {
    const wrong = [
      ...two,
      { type: "answer", hit: null, given: "nite", at: 5_000 },
    ] satisfies WordbiesAction[];

    assert.equal(struckAnswer(play(...two)), null);
    assert.equal(struckAnswer(play(...wrong)), "nite");
    assert.equal(
      struckAnswer(play(...wrong, { type: "clock", at: 5_499 })),
      "nite",
    );
    assert.equal(
      struckAnswer(play(...wrong, { type: "clock", at: 5_500 })),
      null,
    );
  });

  it("lets a knockout's frames play out, then clears it", () => {
    const hit = [
      ...two,
      { type: "answer", hit: 1, given: "night!", at: 5_000 },
    ] satisfies WordbiesAction[];

    assert.equal(play(...hit, { type: "clock", at: 5_599 }).fallen.length, 1);
    assert.equal(play(...hit, { type: "clock", at: 5_600 }).fallen.length, 0);
  });

  it("scores 0 for a knockout once its tag shows a letter, still saving the heart", () => {
    // night is halfway through its walk: its first letter shows.
    const s = play(
      ...two,
      { type: "answer", hit: 1, given: "night!", at: WALK / 2 },
      { type: "clock", at: WALK },
    );

    assert.equal(s.score, 0);
    assert.equal(s.knocked, 1);
    assert.equal(s.hearts, WORDBIES.hearts);
    assert.equal(s.rounds[0]?.reason, "correct");
  });

  it("scores 1 for a knockout just before its first letter shows", () => {
    const s = play(...two, {
      type: "answer",
      hit: 1,
      given: "night!",
      at: WALK / 2 - 1,
    });

    assert.equal(s.score, 1);
  });
});

describe("typing on HARD (#1252)", () => {
  const hard: WordbiesAction[] = [
    { type: "countdown", mode: wordbiesMode("hard") },
    { type: "start", at: 0 },
    { type: "spawn", round: round("night"), at: 0 },
  ];
  // night walks at NORMAL's pace: this is past half its walk, when NORMAL's tag would show letters.
  const late = WALK * 0.7;

  it("walks at NORMAL's pace, its tag never filling in, so a late knockout still scores 1", () => {
    const s = play(...hard, { type: "clock", at: late });

    assert.deepEqual(
      s.walking.map((w) => [w.walkMs, hintLetters(w, late)]),
      [[WALK, 0]],
    );
    assert.equal(
      play(...hard, { type: "answer", hit: 1, given: "night!", at: late })
        .score,
      1,
    );
  });

  it("still shows the answer on the red tag at Stik", () => {
    const s = play(...hard, { type: "clock", at: WALK });

    assert.deepEqual(
      s.reached.map((r) => heldTag(r.wordbie).text),
      ["night!"],
    );
  });
});

describe("answering by PICK (#977)", () => {
  const picking: WordbiesAction[] = [
    {
      type: "countdown",
      mode: { pace: "normal", answerBy: "pick", letters: false },
    },
    { type: "start", at: 0 },
    { type: "spawn", round: round("night"), at: 0 },
    { type: "spawn", round: round("moon"), at: GAP * WORDBIES.pickShare },
  ];
  // Past half of both walks with PICK, when a typed run's tag would show letters.
  const late = 10_000;

  it("shows no answer on any Wordbie's tag, so a late knockout still scores 1", () => {
    const s = play(...picking, { type: "clock", at: late });

    assert.deepEqual(
      s.walking.map((w) => [w.showsAnswer, hintLetters(w, late)]),
      [
        [false, 0],
        [false, 0],
      ],
    );
    assert.equal(
      play(...picking, { type: "answer", hit: 1, given: "night!", at: late })
        .score,
      1,
    );
  });

  it("still shows a typed run's tags their answer", () => {
    const s = play(...started, {
      type: "spawn",
      round: round("night"),
      at: 0,
    });

    assert.equal(s.walking[0]?.showsAnswer, true);
  });

  it("on a wrong pick takes a heart and clears the Wordbie picked for, scoring nothing", () => {
    const s = play(...picking, {
      type: "answer",
      hit: null,
      given: "x",
      at: 5_000,
    });

    assert.equal(s.hearts, WORDBIES.hearts - 1);
    assert.equal(s.hurtKey, 1);
    assert.equal(s.score, 0);
    assert.equal(s.knocked, 0);
    assert.deepEqual(
      s.walking.map((w) => w.round.itemId),
      ["moon"],
    );
    assert.deepEqual(
      s.fallen.map((f) => [f.wordbie.round.itemId, f.at, f.wrong]),
      [["night", 5_000, true]],
    );
    assert.equal(s.rounds[0]?.reason, "wrong");
    assert.equal(s.rounds[0]?.given, "x");
    assert.equal(s.rounds[0]?.round.itemId, "night");
  });

  it("counts a pick that is another Wordbie's answer as wrong for the one picked for", () => {
    const s = play(...picking, {
      type: "answer",
      hit: 2,
      given: "moon!",
      at: 5_000,
    });

    assert.equal(s.hearts, WORDBIES.hearts - 1);
    assert.deepEqual(
      s.walking.map((w) => w.round.itemId),
      ["moon"],
    );
  });

  it("shows a wrong pick struck for the stun, as a wrong typed answer is", () => {
    const s = play(...picking, {
      type: "answer",
      hit: null,
      given: "x",
      at: 5_000,
    });

    assert.equal(s.wrongKey, 1);
    assert.equal(struckAnswer(s), "x");
  });

  it("keeps the wrong pick's four on show while it is struck, then the next Wordbie's", () => {
    const wrong = play(...picking, {
      type: "answer",
      hit: null,
      given: "x",
      at: 5_000,
    });

    assert.equal(picksFor(wrong)?.round.itemId, "night");
    assert.equal(
      picksFor(wordbiesReducer(wrong, { type: "clock", at: 5_500 }))?.round
        .itemId,
      "moon",
    );
  });

  it("ends the run when a wrong pick takes the last heart", () => {
    const s = play(
      ...picking,
      { type: "spawn", round: round("rain"), at: 2 * GAP * WORDBIES.pickShare },
      { type: "answer", hit: null, given: "x", at: 7_000 },
      { type: "answer", hit: null, given: "y", at: 8_000 },
      { type: "answer", hit: null, given: "z", at: 9_000 },
    );

    assert.equal(s.hearts, 0);
    assert.equal(s.phase, "gameOver");
  });
});

describe("waves", () => {
  /** Wave 1's Wordbies, each set off as soon as it is due. */
  const waveOne = (): WordbiesAction[] =>
    Array.from({ length: waveOf(1, "normal", "type").size }, (_, i) => ({
      type: "spawn",
      round: round(`w${i}`),
      at: i * waveOf(1, "normal", "type").spawnGapMs,
    }));
  const knockAll = (from: number): WordbiesAction[] =>
    Array.from({ length: waveOf(1, "normal", "type").size }, (_, i) => ({
      type: "answer",
      hit: i + 1,
      given: `w${i}!`,
      at: from + i,
    }));
  const lastAt =
    (waveOf(1, "normal", "type").size - 1) *
    waveOf(1, "normal", "type").spawnGapMs;

  it("sends the first Wordbie at GO, the next a spawn gap later", () => {
    assert.equal(spawnDue(play(...started), 0), true);

    const one = play(...started, waveOne()[0]);

    assert.equal(
      spawnDue(one, waveOf(1, "normal", "type").spawnGapMs - 1),
      false,
    );
    assert.equal(spawnDue(one, waveOf(1, "normal", "type").spawnGapMs), true);
  });

  it("sets off no second Wordbie before the spawn gap, if a late clock beat sends one (#802)", () => {
    const s = play(...started, waveOne()[0], {
      type: "spawn",
      round: round("again"),
      at: 50,
    });

    assert.deepEqual(
      s.walking.map((w) => w.round.itemId),
      ["w0"],
    );
    assert.equal(s.sent, 1);
    assert.equal(spawnDue(s, waveOf(1, "normal", "type").spawnGapMs), true);
  });

  it("holds the next Wordbie back while the most are on screen", () => {
    // Wave 2 sends more Wordbies than the screen holds: its first ones, a spawn gap apart, fill it.
    const from = 30_000;
    const { spawnGapMs } = waveOf(2, "normal", "type");
    const lastAt2 = from + (WORDBIES.maxOnScreen - 1) * spawnGapMs;
    const full = play(
      ...started,
      ...waveOne(),
      ...knockAll(lastAt + 1),
      { type: "clock", at: from },
      ...Array.from({ length: WORDBIES.maxOnScreen }, (_, i) => ({
        type: "spawn" as const,
        round: round(`n${i}`),
        at: from + i * spawnGapMs,
      })),
    );

    assert.ok(waveOf(2, "normal", "type").size > WORDBIES.maxOnScreen);
    assert.equal(full.walking.length, WORDBIES.maxOnScreen);
    assert.equal(spawnDue(full, lastAt2 + spawnGapMs), false);
  });

  it("sends no more than the wave's Wordbies", () => {
    const s = play(...started, ...waveOne(), {
      type: "answer",
      hit: 1,
      given: "w0!",
      at: lastAt + 1,
    });

    assert.equal(spawnDue(s, lastAt + 60_000), false);
  });

  it("shows the next wave's band once the wave's last Wordbie is gone", () => {
    const s = play(...started, ...waveOne(), ...knockAll(lastAt + 1));
    const goneAt = lastAt + waveOf(1, "normal", "type").size;

    assert.equal(s.wave, 2);
    assert.equal(s.bandUntil, goneAt + WORDBIES.waveBandMs);
    assert.equal(s.knocked, 0);
    assert.equal(spawnDue(s, goneAt + WORDBIES.waveBandMs - 1), false);
    assert.equal(spawnDue(s, goneAt + WORDBIES.waveBandMs), true);
  });

  it("counts a Wordbie that reached Stik as gone too", () => {
    const s = play(...started, ...waveOne(), ...knockAll(lastAt + 1).slice(1), {
      type: "clock",
      at: waveOf(1, "normal", "type").walkMs,
    });

    assert.equal(s.wave, 2);
    assert.equal(s.hearts, WORDBIES.hearts - 1);
  });

  it("walks the next wave's Wordbies faster, and records their rounds in it", () => {
    const s = play(
      ...started,
      ...waveOne(),
      ...knockAll(lastAt + 1),
      { type: "clock", at: 30_000 },
      { type: "spawn", round: round("next"), at: 30_000 },
      {
        type: "answer",
        hit: waveOf(1, "normal", "type").size + 1,
        given: "next!",
        at: 31_000,
      },
    );

    assert.equal(s.bandUntil, null);
    assert.equal(
      s.fallen.at(-1)?.wordbie.walkMs,
      waveOf(2, "normal", "type").walkMs,
    );
    assert.equal(s.rounds.at(-1)?.stage, 2);
    assert.equal(s.knocked, 1);
  });

  it("counts the Wordbies knocked out in the wave", () => {
    assert.equal(
      play(...started, ...waveOne(), ...knockAll(lastAt + 1).slice(0, 2))
        .knocked,
      2,
    );
  });
});

describe("a combo", () => {
  // Three Wordbies a spawn gap apart: each scores until halfway through its walk, so all three do just after the last sets off.
  const three: WordbiesAction[] = [
    ...started,
    { type: "spawn", round: round("night"), at: 0 },
    { type: "spawn", round: round("moon"), at: GAP },
    { type: "spawn", round: round("star"), at: 2 * GAP },
  ];
  const ko = (hit: number, at: number): WordbiesAction => ({
    type: "answer",
    hit,
    given: "x",
    at,
  });

  it("counts scoring knockouts in a row, each within the combo time of the last", () => {
    assert.equal(play(...three, ko(1, 8_100)).combo, 1);
    assert.equal(play(...three, ko(1, 8_100), ko(2, 8_400)).combo, 2);
    assert.equal(
      play(
        ...three,
        ko(1, 8_100),
        ko(2, 8_400),
        ko(3, 8_400 + WORDBIES.comboMs - 1),
      ).combo,
      3,
    );
  });

  it("starts again at 1 after a slower knockout", () => {
    assert.equal(
      play(...three, ko(2, 8_100), ko(3, 8_100 + WORDBIES.comboMs)).combo,
      1,
    );
  });

  it("ends on a wrong answer, a +0 knockout or a heart lost", () => {
    const two = [...three, ko(2, 8_100), ko(3, 8_400)];

    assert.equal(
      play(...two, { type: "answer", hit: null, given: "x", at: 8_500 }).combo,
      0,
    );
    // night's first letter shows halfway through its walk.
    assert.equal(play(...two, ko(1, WALK / 2)).combo, 0);
    assert.equal(play(...two, { type: "clock", at: WALK }).combo, 0);
  });

  it("carries on over a pause, the pause taken off its time", () => {
    const s = play(
      ...three,
      ko(1, 8_100),
      { type: "pause", at: 8_400 },
      { type: "resume", at: 38_400 },
      ko(2, 38_600),
    );

    assert.equal(s.combo, 2);
  });
});

describe("a Wordbie close to Stik", () => {
  const one: WordbiesAction[] = [
    ...started,
    { type: "spawn", round: round("night"), at: 0 },
  ];
  const close = WALK * WORDBIES.dangerFrom;

  it("puts Stik in danger once it has walked the danger share of its walk", () => {
    assert.equal(
      inDanger(play(...one, { type: "clock", at: close - 1 })),
      false,
    );
    assert.equal(inDanger(play(...one, { type: "clock", at: close })), true);
  });

  it("is no danger once it is knocked out", () => {
    const s = play(
      ...one,
      { type: "clock", at: close },
      { type: "answer", hit: 1, given: "night!", at: close },
    );

    assert.equal(inDanger(s), false);
  });
});

describe("pausing while the tab is hidden", () => {
  const paused: WordbiesAction[] = [
    ...started,
    { type: "spawn", round: round("night"), at: 0 },
    { type: "pause", at: 3_000 },
  ];

  it("stops the clock: nothing arrives and nothing sets off", () => {
    const s = play(...paused, { type: "clock", at: 60_000 });

    assert.equal(s.hearts, WORDBIES.hearts);
    assert.equal(spawnDue(s, 60_000), false);
  });

  it("sets off no Wordbie a clock beat sends while paused", () => {
    const s = play(...paused, {
      type: "spawn",
      round: round("moon"),
      at: 6_000,
    });

    assert.equal(s.walking.length, 1);
  });

  it("carries on where it stopped, the pause taken off every time", () => {
    const resumed = [
      ...paused,
      { type: "resume", at: 7_000 },
    ] satisfies WordbiesAction[];

    assert.equal(
      play(...resumed, { type: "clock", at: WALK + 4_000 - 1 }).hearts,
      WORDBIES.hearts,
    );

    const s = play(...resumed, { type: "clock", at: WALK + 4_000 });

    assert.equal(s.hearts, WORDBIES.hearts - 1);
    assert.equal(s.rounds[0]?.atMs, WALK);
    assert.equal(spawnDue(play(...resumed), GAP + 4_000 - 1), false);
    assert.equal(spawnDue(play(...resumed), GAP + 4_000), true);
  });

  it("holds a miss tag through the pause, clearing it once its time is up after", () => {
    const reached = [
      ...started,
      { type: "spawn", round: round("night"), at: 0 },
      { type: "clock", at: WALK },
      { type: "pause", at: WALK + 500 },
      { type: "clock", at: 30_000 },
      { type: "resume", at: WALK + 6_500 },
    ] satisfies WordbiesAction[];

    assert.equal(play(...reached).reached.length, 1);
    assert.equal(
      play(...reached, {
        type: "clock",
        at: WALK + 6_000 + WORDBIES.missTagMs - 1,
      }).reached.length,
      1,
    );
    assert.equal(
      play(...reached, { type: "clock", at: WALK + 6_000 + WORDBIES.missTagMs })
        .reached.length,
      0,
    );
  });

  it("moves the run clock to the pause, then on by the pause's length (#1116)", () => {
    const beat = play(...started, { type: "clock", at: 4_000 });

    assert.equal(beat.clockAt, 4_000);
    assert.equal(
      wordbiesReducer(wordbiesReducer(beat, { type: "pause", at: 4_020 }), {
        type: "resume",
        at: 9_020,
      }).clockAt,
      9_020,
    );
  });

  it("takes no answers while paused", () => {
    assert.equal(
      play(...paused, { type: "answer", hit: 1, given: "night!", at: 6_000 })
        .score,
      0,
    );
  });
});

describe("walkedAt (#1114)", () => {
  const walking = [
    ...started,
    { type: "spawn", round: round("night"), at: 0 },
  ] satisfies WordbiesAction[];

  const walkedBy = (...actions: WordbiesAction[]) => {
    const s = play(...walking, ...actions);
    const [walker] = s.walking;

    assert.ok(walker);

    return walkedAt(s, walker);
  };

  it("is how far a Wordbie has walked at the run clock's last beat", () => {
    assert.equal(walkedBy(), 0);
    assert.equal(walkedBy({ type: "clock", at: 3_000 }), 3_000);
  });

  it("leaves out the pause once the run comes back", () => {
    assert.equal(
      walkedBy(
        { type: "clock", at: 5_000 },
        { type: "pause", at: 5_000 },
        { type: "resume", at: 9_000 },
      ),
      5_000,
    );
  });

  it("counts the walk up to the pause when the clock last beat before it (#1116)", () => {
    assert.equal(
      walkedBy(
        { type: "clock", at: 1_000 },
        { type: "pause", at: 5_000 },
        { type: "resume", at: 9_000 },
      ),
      5_000,
    );
  });

  it("puts a Wordbie drawn late where the run clock says, a spawn gap from the one before", () => {
    const s = play(
      ...walking,
      { type: "spawn", round: round("day"), at: GAP },
      { type: "clock", at: 9_000 },
    );

    assert.deepEqual(
      s.walking.map((w) => walkedAt(s, w)),
      [9_000, 9_000 - GAP],
    );
  });

  it("is never more than the whole walk, nor less than none", () => {
    const s = play(...walking, { type: "clock", at: WALK - 1 });
    const [walker] = s.walking;

    assert.ok(walker);
    assert.equal(walkedAt(s, { ...walker, spawnAt: -5_000 }), WALK);
    assert.equal(walkedAt(s, { ...walker, spawnAt: WALK }), 0);
  });
});

describe("a run started with the account's best", () => {
  /** A run over with a score of 3, four Wordbies in. */
  const over = (best: number, readAt: "before" | "mid-run" = "before") => {
    const actions: WordbiesAction[] = [
      ...started,
      ...["a", "b", "c", "d"].map((id, i) => ({
        type: "spawn" as const,
        round: round(id),
        at: i * WORDBIES.spawnGapMs,
      })),
    ];
    const run =
      readAt === "before"
        ? actions.reduce(wordbiesReducer, initialWordbies(best))
        : wordbiesReducer(actions.reduce(wordbiesReducer, initialWordbies()), {
            type: "loadBest",
            best,
          });

    return wordbiesReducer(
      { ...run, score: 3 },
      { type: "clock", at: 2 * WORDBIES.spawnGapMs + WORDBIES.walkMs },
    );
  };

  it("doesn't beat it with a run under it", () => {
    const { phase, best, beatsBest } = over(4);

    assert.deepEqual([phase, best, beatsBest], ["gameOver", 4, false]);
  });

  it("beats it with a run over it, told once the run is saved", () => {
    const beaten = over(2);

    assert.deepEqual(
      [beaten.beatsBest, beaten.newBest, beaten.best],
      [true, false, 2],
    );
    const saved = wordbiesReducer(beaten, {
      type: "save",
      step: "done",
      game: beaten.startedAt,
      best: 3,
    });

    assert.deepEqual([saved.newBest, saved.best], [true, 3]);
  });

  it("goes by a best read only once the run is on (#1425)", () => {
    assert.deepEqual(over(4, "mid-run"), over(4));
    assert.deepEqual(over(2, "mid-run"), over(2));
  });

  it("keeps a guest's best null", () => {
    assert.equal(play(...started).best, null);
  });
});

describe("ready, BACK from a run to its ready screen (#1175)", () => {
  const room = { type: "room", walk: 300, wordbie: 40, tag: 60 } as const;

  it("takes a run under way back to the ready screen, keeping the best and the scene's room", () => {
    const actions: WordbiesAction[] = [
      room,
      ...started,
      { type: "spawn", round: round("a"), at: 0 },
      { type: "answer", hit: 1, given: "a!", at: 100 },
      { type: "ready" },
    ];
    const ready = actions.reduce(wordbiesReducer, initialWordbies(7));

    assert.equal(ready.phase, "idle");
    assert.equal(ready.score, 0);
    assert.deepEqual(ready.rounds, []);
    assert.equal(ready.best, 7);
    assert.deepEqual(ready.room, play(room).room);
  });

  it("takes game over back to the ready screen", () => {
    const over: WordbiesState = { ...play(...started), phase: "gameOver" };

    assert.equal(wordbiesReducer(over, { type: "ready" }).phase, "idle");
  });

  it("does nothing on the ready screen", () => {
    const idle = initialWordbies();

    assert.equal(wordbiesReducer(idle, { type: "ready" }), idle);
  });

  it("ignores the countdown's late beat and GO once BACK has left it", () => {
    const ready = play(
      { type: "countdown", mode: wordbiesMode("normal") },
      { type: "ready" },
    );

    assert.equal(wordbiesReducer(ready, { type: "tick" }), ready);
    assert.equal(wordbiesReducer(ready, { type: "start", at: 1 }), ready);
  });
});
