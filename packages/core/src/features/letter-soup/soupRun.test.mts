/**
 * Unit tests for a Letter soup run's reducer (#1290): the two presses, a
 * bowl's time, hearts, score and the bowls dealt after one another.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { LETTER_SOUP } from "../../config/letterSoup.ts";
import type { Round } from "../../game/types.ts";
import { graphemes } from "../../lib/graphemes.ts";
import { cellLook, flamesLit } from "./soupLook.ts";
import {
  type Bowl,
  bowlTime,
  dealDue,
  initialSoup,
  type SoupAction,
  soupReducer,
  type SoupState,
} from "./soupRun.ts";
import type { SoupWord } from "./soupWords.ts";

const round = (word: string, tier: number): Round => ({
  itemId: `word.${word}`,
  promptId: `word.${word}`,
  tier,
  promptKind: "toTarget",
  prompt: { text: `the ${word}`, lang: "en", dir: "ltr" },
  accepted: [word],
  reveal: { text: `el ${word}`, lang: "es", dir: "ltr" },
  answerLang: { code: "es", dir: "ltr", name: "Spanish", script: "latin" },
});
const hidden = (word: string): SoupWord =>
  ({ item: { id: `word.${word}` }, letters: graphemes(word) }) as SoupWord;

/** GATO across the top row and SOL down the last column of a 5 × 5 pot. */
const BOWL: Bowl = {
  pot: {
    side: 5,
    letters: graphemes("gatoxxxxxsxxxxoxxxxlxxxxx"),
    placed: [
      { word: hidden("gato"), cells: [0, 1, 2, 3] },
      { word: hidden("sol"), cells: [9, 14, 19] },
    ],
  },
  rounds: [round("gato", 1), round("sol", 2)],
};

const play = (state: SoupState, ...actions: SoupAction[]) =>
  actions.reduce(soupReducer, state);

/** A NORMAL run at GO, on the run clock's 1000. */
const started = (
  over: Partial<{ best: number | null }> = {},
  difficulty: "easy" | "normal" | "hard" = "normal",
) =>
  play(
    initialSoup(over.best ?? null),
    { type: "countdown", difficulty },
    { type: "tick" },
    { type: "tick" },
    { type: "tick" },
    { type: "start", bowl: BOWL, at: 1000 },
  );
const press = (cell: number, at = 2000): SoupAction => ({
  type: "press",
  cell,
  at,
});
const clock = (at: number): SoupAction => ({ type: "clock", at });
const NORMAL_MS = LETTER_SOUP.pots.normal.timeMs;

describe("a run's start", () => {
  it("waits on the ready screen with three hearts", () => {
    const s = initialSoup(120);

    assert.equal(s.phase, "idle");
    assert.equal(s.hearts, 3);
    assert.equal(s.best, 120);
  });

  it("counts 3, 2, 1, GO, then deals the first bowl", () => {
    let s = soupReducer(initialSoup(null), {
      type: "countdown",
      difficulty: "normal",
    });

    assert.deepEqual([s.phase, s.count], ["countdown", 3]);
    s = play(s, { type: "tick" }, { type: "tick" }, { type: "tick" });
    assert.equal(s.count, 0);
    s = soupReducer(s, { type: "start", bowl: BOWL, at: 1000 });
    assert.equal(s.phase, "playing");
    assert.equal(s.bowl, 1);
    assert.equal(s.dealt?.pot, BOWL.pot);
    assert.equal(s.timeMs, NORMAL_MS);
  });

  it("ignores a late countdown beat or GO outside the countdown", () => {
    const idle = initialSoup(null);

    assert.equal(soupReducer(idle, { type: "tick" }), idle);
    assert.equal(soupReducer(idle, { type: "start", bowl: BOWL, at: 5 }), idle);

    const s = started();

    assert.equal(soupReducer(s, { type: "start", bowl: BOWL, at: 9000 }), s);
  });
});

describe("the two presses", () => {
  it("holds the first letter pressed, and lets go of it when pressed again", () => {
    const s = soupReducer(started(), press(0));

    assert.equal(s.held, 0);
    assert.equal(soupReducer(s, press(0)).held, null);
    assert.equal(soupReducer(s, { type: "release" }).held, null);
  });

  it("finds a word from its first letter to its last", () => {
    const s = play(started(), press(0, 2000), press(3, 4000));

    assert.deepEqual(s.found, [0]);
    assert.equal(s.held, null);
    assert.equal(s.score, 10);
    assert.deepEqual(s.rounds, [
      {
        round: BOWL.rounds[0],
        reason: "correct",
        given: "el gato",
        // No answer time: a bowl's clues all show at once, so none is timed.
        answerMs: null,
        atMs: 3000,
        stage: 1,
      },
    ]);
  });

  it("finds a word from its last letter to its first too", () => {
    assert.deepEqual(play(started(), press(19), press(9)).found, [1]);
  });

  it("scores 10 points times the word's tier", () => {
    assert.equal(play(started(), press(9), press(19)).score, 20);
  });

  it("shakes a pick that isn't a hidden word for 0.4 s, and costs nothing", () => {
    const s = play(started(), press(0, 2000), press(2, 2100));

    assert.deepEqual(s.wrong?.cells, [0, 1, 2]);
    assert.equal(s.wrongKey, 1);
    assert.equal(s.held, null);
    assert.deepEqual([s.hearts, s.score, s.rounds.length], [3, 0, 0]);
    assert.ok(soupReducer(s, clock(2499)).wrong);
    assert.equal(soupReducer(s, clock(2500)).wrong, null);
  });

  it("shakes only the two letters pressed when they share no line", () => {
    assert.deepEqual(play(started(), press(0), press(7)).wrong?.cells, [0, 7]);
  });

  it("doesn't find a word twice", () => {
    const s = play(started(), press(0), press(3), press(0), press(3));

    assert.deepEqual(s.found, [0]);
    assert.equal(s.score, 10);
    assert.deepEqual(s.wrong?.cells, [0, 1, 2, 3]);
  });

  it("doesn't hold the letter that finished a word when it is pressed again", () => {
    const s = play(started(), press(0), press(3), press(3));

    assert.deepEqual(s.found, [0]);
    assert.equal(s.held, null);
  });

  it("holds that letter again once another has been pressed", () => {
    const s = play(started(), press(0), press(3), press(9), press(9));

    assert.equal(s.held, null);
    assert.equal(soupReducer(s, press(3)).held, 3);
  });

  it("ignores a press off the pot, or outside a bowl", () => {
    const s = started();

    assert.equal(soupReducer(s, press(25)), s);
    assert.equal(soupReducer(s, press(-1)), s);
    assert.equal(soupReducer(initialSoup(null), press(0)).held, null);
  });
});

describe("a bowl cleared", () => {
  const cleared = () =>
    play(started(), press(0), press(3), press(9, 5000), press(19, 6000));

  it("scores 50, shows the BOWL band and counts the bowl", () => {
    const s = cleared();

    assert.equal(s.score, 10 + 20 + 50);
    assert.equal(s.bowl, 2);
    assert.deepEqual(s.band, {
      kind: "cleared",
      until: 6000 + LETTER_SOUP.bowlBandMs,
    });
    assert.equal(s.hearts, 3);
  });

  it("deals the next bowl once the band is over, with 5 s less", () => {
    const s = cleared();
    const until = 6000 + LETTER_SOUP.bowlBandMs;

    assert.equal(dealDue(s, until - 1), false);
    assert.equal(dealDue(s, until), true);
    assert.equal(
      soupReducer(s, { type: "deal", bowl: BOWL, at: until - 1 }),
      s,
    );

    const next = soupReducer(s, { type: "deal", bowl: BOWL, at: until });

    assert.equal(next.band, null);
    assert.deepEqual(next.found, []);
    assert.equal(next.dealtAt, until);
    assert.equal(next.timeMs, NORMAL_MS - 5000);
    assert.equal(next.pots, 2);
  });

  it("takes no press and runs no time while the band shows", () => {
    const s = cleared();

    assert.equal(soupReducer(s, press(0, 6100)), s);
    assert.equal(soupReducer(s, clock(1000 + NORMAL_MS)).hearts, 3);
  });

  it("isn't due a bowl while one is being played", () => {
    assert.equal(dealDue(started(), 99_999), false);
  });
});

describe("bowlTime", () => {
  it("is the difficulty's time for bowl 1", () => {
    assert.equal(bowlTime("easy", 0), 50_000);
    assert.equal(bowlTime("normal", 0), 60_000);
    assert.equal(bowlTime("hard", 0), 75_000);
  });

  it("loses 5 s a bowl cleared, down to 15 s on EASY, 20 s on NORMAL and 25 s on HARD", () => {
    assert.equal(bowlTime("easy", 1), 45_000);
    assert.equal(bowlTime("easy", 7), 15_000);
    assert.equal(bowlTime("easy", 8), 15_000);
    assert.equal(bowlTime("normal", 1), 55_000);
    assert.equal(bowlTime("normal", 8), 20_000);
    assert.equal(bowlTime("normal", 9), 20_000);
    assert.equal(bowlTime("hard", 1), 70_000);
    assert.equal(bowlTime("hard", 10), 25_000);
    assert.equal(bowlTime("hard", 11), 25_000);
  });
});

describe("a bowl's time", () => {
  const end = 1000 + NORMAL_MS;

  it("runs from when the bowl is dealt and doesn't refill on a found word", () => {
    const s = play(started(), press(0, 30_000), press(3, 31_000));

    assert.equal(soupReducer(s, clock(end - 1)).band, null);
    assert.equal(soupReducer(s, clock(end)).band?.kind, "timeUp");
  });

  it("at TIME UP breaks a heart, keeps the bowl count and marks the words left too slow", () => {
    const s = play(started(), press(0, 2000), press(3, 3000), clock(end));

    assert.equal(s.hearts, 2);
    assert.equal(s.hurtKey, 1);
    assert.equal(s.bowl, 1);
    assert.deepEqual(s.band, { kind: "timeUp", until: end + 4000 });
    assert.deepEqual(s.rounds.at(-1), {
      round: BOWL.rounds[1],
      reason: "timeout",
      answerMs: null,
      atMs: NORMAL_MS,
      stage: 1,
    });
    assert.equal(s.held, null);
  });

  it("deals a new bowl 4 s later, time enough to read the words left with the same time", () => {
    const s = play(started(), clock(end));

    assert.equal(dealDue(s, end + 3999), false);
    assert.equal(dealDue(s, end + 4000), true);

    const next = soupReducer(s, { type: "deal", bowl: BOWL, at: end + 4000 });

    assert.equal(next.timeMs, NORMAL_MS);
    assert.equal(next.bowl, 1);
  });

  it("is over with the last heart, once TIME UP has shown the words left", () => {
    let s = started({ best: 5 });
    let at = 1000;

    for (let heart = 0; heart < 3; heart++) {
      at += NORMAL_MS;
      s = soupReducer(s, clock(at));

      if (heart < 2) {
        at += 4000;
        s = soupReducer(s, { type: "deal", bowl: BOWL, at });
      }
    }

    assert.equal(s.hearts, 0);
    assert.equal(s.phase, "playing");
    assert.equal(dealDue(s, at + 4000), false);
    s = soupReducer(s, clock(at + 4000));
    assert.equal(s.phase, "gameOver");
    assert.equal(s.band, null);
    assert.equal(s.rounds.length, 6);
    assert.equal(s.newBest, false);
  });
});

describe("the best score", () => {
  const lose = (s: SoupState) => {
    let at = 50_000;

    while (s.phase !== "gameOver") {
      at += 200_000;
      s = soupReducer(s, clock(at));

      if (dealDue(s, at + 4000)) {
        at += 4000;
        s = soupReducer(s, { type: "deal", bowl: BOWL, at });
      }
    }

    return s;
  };

  /** The run's save got through. */
  const saved = (s: SoupState) =>
    soupReducer(s, {
      type: "save",
      step: "done",
      game: s.startedAt,
      best: s.score,
    });

  it("is beaten by a higher score, for an account, once that is saved", () => {
    const s = lose(play(started({ best: 5 }), press(0), press(3)));

    assert.deepEqual(
      [s.score, s.beatsBest, s.newBest, s.best],
      [10, true, false, 5],
    );
    assert.deepEqual([saved(s).newBest, saved(s).best], [true, 10]);
  });

  it("is never a guest's", () => {
    const s = lose(play(started(), press(0), press(3)));

    assert.deepEqual([s.beatsBest, s.best], [false, null]);
  });

  it("is kept through play again and BACK to the ready screen", () => {
    const over = saved(lose(play(started({ best: 5 }), press(0), press(3))));
    const again = soupReducer(over, {
      type: "countdown",
      difficulty: "hard",
    });

    assert.deepEqual(
      [again.best, again.score, again.hearts, again.bowl, again.rounds.length],
      [10, 0, 3, 1, 0],
    );
    assert.equal(again.difficulty, "hard");

    const ready = soupReducer(over, { type: "ready" });

    assert.deepEqual([ready.phase, ready.best, ready.score], ["idle", 10, 0]);
  });
});

describe("the tab hidden", () => {
  it("pauses the bowl's time, the band and the shake", () => {
    const s = play(
      started(),
      press(0, 2000),
      press(2, 2100),
      { type: "pause", at: 2200 },
      { type: "resume", at: 60_200 },
    );

    assert.equal(s.dealtAt, 1000 + 58_000);
    assert.equal(s.startedAt, 1000 + 58_000);
    assert.equal(s.wrong?.until, 2500 + 58_000);
    assert.equal(soupReducer(s, clock(1000 + NORMAL_MS)).band, null);
  });

  it("takes no press and runs no time while paused", () => {
    const s = soupReducer(started(), { type: "pause", at: 2000 });

    assert.equal(soupReducer(s, press(0, 2100)), s);
    assert.equal(soupReducer(s, clock(999_999)), s);
  });
});

describe("flamesLit", () => {
  it("is every flame as the bowl is dealt, going out one by one to none", () => {
    const s = started();
    const lit = (at: number) => flamesLit(soupReducer(s, clock(at)));

    assert.equal(flamesLit(s), LETTER_SOUP.flames);
    assert.equal(lit(1000 + NORMAL_MS / LETTER_SOUP.flames), 14);
    assert.equal(lit(1000 + NORMAL_MS - 1), 1);
    assert.equal(lit(1000 + NORMAL_MS), 0);
  });

  it("goes out evenly over the whole bowl, at every difficulty's first and shortest time", () => {
    for (const difficulty of ["easy", "normal", "hard"] as const) {
      for (const timeMs of [
        bowlTime(difficulty, 0),
        bowlTime(difficulty, 99),
      ]) {
        const bowl = { ...started(), dealtAt: 0, timeMs };

        for (let out = 0; out <= LETTER_SOUP.flames; out++) {
          const clockAt = Math.ceil((out * timeMs) / LETTER_SOUP.flames);

          assert.equal(
            flamesLit({ ...bowl, clockAt }),
            LETTER_SOUP.flames - out,
            `${difficulty}, ${String(timeMs)} ms, ${String(out)} out`,
          );
        }
      }
    }
  });

  it("is every flame before a run", () => {
    assert.equal(flamesLit(initialSoup(null)), LETTER_SOUP.flames);
  });
});

describe("cellLook", () => {
  it("is found, held, wrong or plain while a bowl plays", () => {
    const s = play(started(), press(0), press(3), press(9), press(4, 3000));
    const held = soupReducer(s, press(20, 3100));

    assert.equal(cellLook(s, 0), "found");
    assert.equal(cellLook(s, 4), "wrong");
    assert.equal(cellLook(held, 20), "held");
    assert.equal(cellLook(s, 21), "plain");
  });

  it("is left for the words not found at TIME UP", () => {
    const s = play(started(), press(0), press(3), clock(1000 + NORMAL_MS));

    assert.equal(cellLook(s, 9), "left");
    assert.equal(cellLook(s, 0), "found");
    assert.equal(cellLook(s, 5), "plain");
  });
});
