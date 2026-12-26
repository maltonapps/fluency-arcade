/**
 * Unit tests for Typing race's rules: typing words until the run stops, WPM
 * and accuracy, and what a run puts in the round log.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RULES } from "../../../config/game.ts";
import { isKindOf, promptKindFor, wayOf } from "../shared/ids.ts";
import {
  clockText,
  initialRace,
  type RaceAction,
  raceReducer,
  raceScore,
  type RaceState,
  runLength,
} from "./race.ts";
import { raceMisses, raceRounds } from "./raceRounds.ts";
import type { RacePiece } from "./raceText.ts";

const word = (id: string, text: string): RacePiece => ({
  itemId: id,
  promptId: id,
  words: [text],
});
const sentence = (id: string, item: string, text: string): RacePiece => ({
  itemId: item,
  promptId: id,
  words: text.split(" "),
  translation: `${id} meaning`,
});

const run = (state: RaceState, ...actions: RaceAction[]) =>
  actions.reduce(raceReducer, state);

/** A run started at 1000 ms on these pieces. */
function started(pieces: RacePiece[]): RaceState {
  const ticks = Array.from({ length: RULES.countdownFrom }, (): RaceAction => ({
    type: "tick",
  }));

  return run(initialRace(), { type: "countdown" }, ...ticks, {
    type: "start",
    pieces,
    at: 1000,
  });
}

const type = (value: string, at: number, composing = ""): RaceAction => ({
  type: "input",
  value,
  composing,
  at,
});

const WORDS = [
  word("w1", "사과"),
  word("w2", "학교"),
  word("w3", "친구"),
  word("w4", "바다"),
];

describe("a run", () => {
  it("opens on the ready screen and starts after the countdown", () => {
    const state = started(WORDS);

    assert.equal(initialRace().phase, "idle");
    assert.equal(state.phase, "playing");
    assert.deepEqual(
      state.words.map((w) => w.text),
      ["사과", "학교", "친구", "바다"],
    );
  });

  it("finishes a word on Space, even with mistakes, and moves on", () => {
    const state = run(started(WORDS), type("사과 ", 1500), type("핚교 ", 2500));

    assert.deepEqual(
      state.done.map((d) => [d.typed, d.right]),
      [
        ["사과", true],
        ["핚교", false],
      ],
    );
    assert.equal(state.typed, "");
  });

  it("finishes a word on Enter", () => {
    const state = run(started(WORDS), type("사과", 1500), {
      type: "enter",
      at: 1600,
    });

    assert.equal(state.done.length, 1);
    assert.equal(state.done[0].right, true);
  });

  it("finishes nothing on Space or Enter with nothing typed", () => {
    const state = run(started(WORDS), type(" ", 1500), {
      type: "enter",
      at: 1600,
    });

    assert.equal(state.done.length, 0);
  });

  it("doesn't finish a word while a syllable is being composed", () => {
    const composing = run(started(WORDS), type("사고", 1500, "고"), {
      type: "enter",
      at: 1550,
    });

    assert.equal(composing.done.length, 0);
    assert.equal(composing.composing, "고");

    const composed = run(composing, type("사과", 1600), type("사과 ", 1700));

    assert.equal(composed.done.length, 1);
    assert.equal(composed.done[0].right, true);
  });

  it("times each word from its first key to its Space", () => {
    const state = run(
      started(WORDS),
      type("사", 1200),
      type("사과", 1400),
      type("사과 ", 1900),
    );

    assert.equal(state.done[0].startedAt, 1200);
    assert.equal(state.done[0].endedAt, 1900);
  });

  it("ends when the clock runs out, dropping the word in progress", () => {
    const state = run(started(WORDS), type("사과 학", 1500), {
      type: "timeUp",
    });

    assert.equal(state.phase, "gameOver");
    assert.equal(state.done.length, 1);
    assert.equal(raceRounds(state).length, 1);
  });

  it("runs on with no time limit until it stops (#923)", () => {
    const state = run(
      started(WORDS),
      type("사과 ", 181_000),
      { type: "stop", at: 241_000 },
      type("학교 ", 301_000),
    );

    assert.deepEqual(
      state.done.map((d) => d.typed),
      ["사과"],
    );
  });

  it("stops early, keeping only the words finished by then (Avalanche run's catch)", () => {
    const state = run(
      started(WORDS),
      type("사과 ", 1500),
      type("학교 ", 2500),
      { type: "stop", at: 2000 },
      type("친구 ", 2600),
    );

    assert.equal(state.stoppedAt, 2000);
    assert.deepEqual(
      state.done.map((d) => d.typed),
      ["사과"],
    );
    assert.equal(state.typed, "");
  });

  it("stops only once, and only while typing", () => {
    const stopped = run(
      started(WORDS),
      { type: "stop", at: 2000 },
      { type: "stop", at: 3000 },
    );

    assert.equal(stopped.stoppedAt, 2000);
    assert.equal(
      run(initialRace(), { type: "stop", at: 2000 }).stoppedAt,
      null,
    );
  });

  it("adds words dealt later after the ones ahead", () => {
    const state = run(started(WORDS), {
      type: "deal",
      pieces: [word("w5", "하늘")],
    });

    assert.equal(state.words.at(-1)?.text, "하늘");
    assert.equal(state.words.at(-1)?.piece, 4);
  });

  it("plays again from a fresh countdown", () => {
    const over = run(started(WORDS), type("사과 ", 1500), { type: "timeUp" });
    const again = run(over, { type: "countdown" });

    assert.equal(again.phase, "countdown");
    assert.equal(again.done.length, 0);
  });
});

describe("runLength", () => {
  it("is the time from GO, up to the stop", () => {
    const endless = started(WORDS);

    assert.equal(runLength(endless, 91_000), 90_000);
    assert.equal(runLength({ ...endless, stoppedAt: 31_000 }, 91_000), 30_000);
    assert.equal(runLength(endless, 500), 0);
  });
});

describe("the scores", () => {
  it("count whole words right per minute, and accuracy as right of finished", () => {
    const state = run(
      started(WORDS),
      type("사과 ", 1500),
      type("핚교 ", 2000),
      type("친구 ", 2500),
    );

    // Two words right over the run's first minute.
    assert.deepEqual(raceScore(state, 61_000), {
      right: 2,
      finished: 3,
      wpm: 2,
      accuracy: 67,
    });
  });

  it("count WPM over the time the run has lasted, to its stop", () => {
    // Two words right in 30 s is 4 WPM; stopped at 0:45, 2.67 rounds to 3.
    const typed = run(started(WORDS), type("사과 학교 ", 1500));

    assert.equal(raceScore(typed, 31_000).wpm, 4);
    assert.equal(raceScore({ ...typed, stoppedAt: 46_000 }).wpm, 3);
    assert.equal(raceScore({ ...typed, stoppedAt: 46_000 }, 61_000).wpm, 3);
    assert.equal(raceScore(typed, 1000).wpm, 0);
  });

  it("start at 0 WPM and 100% accuracy", () => {
    assert.deepEqual(raceScore(started(WORDS)), {
      right: 0,
      finished: 0,
      wpm: 0,
      accuracy: 100,
    });
  });

  it("make a new best only over an account's best", () => {
    const play = (best: number | null) =>
      run(
        started(WORDS),
        { type: "loadBest", best },
        type("사과 학교 ", 1500),
        { type: "stop", at: 61_000 },
        { type: "timeUp" },
      );

    assert.equal(play(1).beatsBest, true);
    assert.equal(play(1).best, 1);
    assert.equal(play(2).beatsBest, false);
    assert.equal(play(null).beatsBest, false);
    const saved = raceReducer(play(1), {
      type: "save",
      step: "done",
      game: play(1).startedAt,
      best: 2,
    });

    assert.deepEqual([saved.newBest, saved.best], [true, 2]);
  });

  it("keep the best the run started with, after a new best too", () => {
    const state = run(
      initialRace(),
      { type: "loadBest", best: 1 },
      { type: "countdown" },
      { type: "start", pieces: WORDS, at: 1000 },
      type("사과 학교 ", 1500),
      { type: "stop", at: 61_000 },
      { type: "timeUp" },
      { type: "save", step: "done", game: 1000, best: 2 },
    );

    assert.equal(state.best, 2);
    assert.equal(state.bestAtStart, 1);
  });
});

describe("a sentence written without spaces counts word by word (#1375)", () => {
  const unspaced = (id: string, ...tiles: string[]): RacePiece => ({
    itemId: id,
    promptId: id,
    words: [tiles.join("")],
    tiles,
  });
  const JA = unspaced("ja", "これ", "は", "何", "ですか。");
  const ZH = unspaced("zh", "我们", "是", "同学。");
  const counted = (state: RaceState) =>
    state.counted.map((c) => [c.right, c.endedAt]);

  it("counts each Japanese word as it is typed, the last on Space", () => {
    const typed = run(
      started([JA]),
      type("こ", 1500),
      type("これ", 2000),
      type("これは", 3000),
      type("これは何", 4000),
      type("これは何ですか。", 5000),
    );

    assert.deepEqual(counted(typed), [
      [true, 2000],
      [true, 3000],
      [true, 4000],
    ]);
    // Typing is as before: the sentence is still the one word being typed.
    assert.equal(typed.done.length, 0);
    assert.equal(typed.typed, "これは何ですか。");

    const finished = run(typed, type("これは何ですか。 ", 6000));

    assert.deepEqual(counted(finished).at(-1), [true, 6000]);
    assert.deepEqual(raceScore(finished, 61_000), {
      right: 4,
      finished: 4,
      wpm: 4,
      accuracy: 100,
    });
    assert.equal(raceRounds(finished).length, 1);
  });

  it("counts Chinese words the same, and goes on to the next sentence's", () => {
    const state = run(
      started([ZH, JA]),
      type("我们是", 2000),
      type("我们是同学。", 3000),
      { type: "enter", at: 3500 },
      type("これ", 4000),
    );

    assert.deepEqual(counted(state), [
      [true, 2000],
      [true, 2000],
      [true, 3500],
      [true, 4000],
    ]);
    assert.equal(raceScore(state, 61_000).wpm, 4);
  });

  it("counts the words of a language with spaces on their Space, as before", () => {
    const state = run(
      started([sentence("g1", "veo", "Yo no la veo.")]),
      type("Yo", 1500),
      type("Yo ", 2000),
      type("no lo ", 3000),
    );

    assert.deepEqual(counted(state), [
      [true, 2000],
      [true, 3000],
      [false, 3000],
    ]);
    assert.equal(raceScore(state, 61_000).wpm, 2);
  });

  it("waits for a word the keyboard is still composing", () => {
    const composing = run(started([JA]), type("これは", 2000, "は"));

    assert.deepEqual(counted(composing), [[true, 2000]]);
    assert.deepEqual(counted(run(composing, type("これは", 2500))), [
      [true, 2000],
      [true, 2500],
    ]);
  });

  it("counts a word once, however often it is deleted and typed again", () => {
    const state = run(
      started([JA]),
      type("これ", 2000),
      type("こ", 2500),
      type("これ", 3000),
    );

    assert.deepEqual(counted(state), [[true, 2000]]);
  });

  it("counts a mistyped word right once it is put right, or wrong when the sentence is finished, ending on the mistake", () => {
    const slip = run(started([JA]), type("これわ何", 2000));

    assert.deepEqual(counted(slip), [
      [true, 2000],
      [true, 2000],
    ]);
    assert.equal(
      raceScore(run(slip, type("これ", 2500), type("これは", 3000))).right,
      3,
    );

    const finished = run(slip, type("これわ何ですか。 ", 4000));

    assert.deepEqual(counted(finished).slice(2), [
      [true, 4000],
      [false, 4000],
    ]);
    assert.equal(raceScore(finished).accuracy, 75);
    assert.equal(raceRounds(finished)[0].right, false);
  });

  it("scores a word deleted and retyped wrong as wrong, though the lead it won stays", () => {
    const state = run(
      started([JA]),
      type("これ", 2000),
      type("これは", 3000),
      type("これ", 3500),
      type("これわ何ですか。 ", 4000),
    );

    assert.deepEqual(raceScore(state, 61_000), {
      right: 3,
      finished: 4,
      wpm: 3,
      accuracy: 75,
    });
    // は won its word of lead at 3000, and the finish ends on the mistake.
    assert.deepEqual(counted(state)[1], [true, 3000]);
    assert.deepEqual(counted(state).at(-1), [false, 4000]);
  });

  it("counts the last word wrong with letters missing or typed past it", () => {
    for (const typed of ["これは何です ", "これは何ですか。。 "]) {
      const state = run(started([JA]), type(typed, 2000));

      assert.deepEqual(
        state.counted.map((c) => c.right),
        [true, true, true, false],
      );
    }
  });

  it("keeps the words typed before the snow's catch, of a sentence it cut off", () => {
    const state = run(
      started([JA]),
      type("これ", 2000),
      type("これは", 3000),
      { type: "stop", at: 2500 },
      { type: "timeUp" },
    );

    assert.deepEqual(counted(state), [[true, 2000]]);
    assert.deepEqual(raceRounds(state), []);
  });
});

describe("the round log", () => {
  it("has one round per finished word, with what was typed and its time", () => {
    const state = run(
      started(WORDS),
      type("사", 1200),
      type("사과 ", 1500),
      type("핚교 ", 2000),
    );

    assert.deepEqual(raceRounds(state), [
      {
        itemId: "w1",
        promptId: "w1",
        right: true,
        given: "사과",
        answerMs: 300,
        atMs: 500,
      },
      {
        itemId: "w2",
        promptId: "w2",
        right: false,
        given: "핚교",
        answerMs: 0,
        atMs: 1000,
      },
    ]);
  });

  it("counts a sentence once, under the item it tests, wrong if any word was", () => {
    const pieces = [
      sentence("g1", "llave", "¿Dónde está la llave?"),
      sentence("g2", "veo", "Yo no la veo."),
    ];
    const state = run(
      started(pieces),
      type("¿Dónde ", 1500),
      type("está la llave? ", 3000),
      type("Yo no ", 3500),
      type("la veo ", 4000),
    );
    const rounds = raceRounds(state);

    assert.equal(rounds.length, 2);
    assert.deepEqual(rounds[0], {
      itemId: "llave",
      promptId: "g1",
      right: true,
      given: "¿Dónde está la llave?",
      answerMs: 1500,
      atMs: 2000,
    });
    assert.equal(rounds[1].right, false);
    assert.equal(rounds[1].given, "Yo no la veo");
  });

  it("leaves out a sentence the clock cut off", () => {
    const pieces = [sentence("g1", "llave", "¿Dónde está la llave?")];
    const state = run(started(pieces), type("¿Dónde está ", 1500), {
      type: "timeUp",
    });

    assert.deepEqual(raceRounds(state), []);
  });
});

describe("the words to review", () => {
  it("are the mistyped words, each with what was typed and its piece", () => {
    const pieces = [word("w1", "사과"), sentence("g1", "llave", "la llave?")];
    const state = run(started(pieces), type("사과 la llave ", 1500));

    assert.deepEqual(raceMisses(state), [
      { shown: "llave?", typed: "llave", piece: pieces[1] },
    ]);
  });
});

describe("word history", () => {
  it("keeps a run's rounds under the typing prompt kind, with no direction", () => {
    assert.equal(promptKindFor("typing-race", "toTarget"), "typing");
    assert.ok(isKindOf("typing-race", null, "typing"));
    assert.ok(!isKindOf("typing-race", "toTarget", "typing"));
    assert.ok(!isKindOf("typing-race", null, "toTarget"));
    assert.deepEqual(wayOf("typing"), {
      minigame: "typing-race",
      direction: null,
    });
  });
});

describe("clockText", () => {
  it("reads as m:ss", () => {
    assert.equal(clockText(60), "1:00");
    assert.equal(clockText(13), "0:13");
    assert.equal(clockText(0), "0:00");
  });
});

describe("ready, BACK from a run to its ready screen (#1175)", () => {
  it("takes a run under way back to the ready screen, with nothing typed", () => {
    const typing = run(started(WORDS), type("사과 ", 2000), {
      type: "loadBest",
      best: 30,
    });
    const ready = run(typing, { type: "ready" });

    assert.equal(ready.phase, "idle");
    assert.deepEqual(ready.done, []);
    assert.deepEqual(ready.words, []);
    assert.equal(ready.best, 30);
  });

  it("takes game over back to the ready screen", () => {
    const over = run(started(WORDS), { type: "timeUp" });

    assert.equal(over.phase, "gameOver");
    assert.equal(run(over, { type: "ready" }).phase, "idle");
  });

  it("does nothing on the ready screen", () => {
    const idle = initialRace();

    assert.equal(raceReducer(idle, { type: "ready" }), idle);
  });
});
