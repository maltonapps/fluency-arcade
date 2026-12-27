/**
 * Unit tests for the level check's rules (#769): the order of its steps, a
 * band's score, the order bands are checked in, the quick check's drop and
 * the difficulty a level sets.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { LEVEL_CHECK } from "../../config/game.ts";
import { isRightAnswer } from "../../game/answer.ts";
import { getPackShell, loadMadeUp, loadPack } from "../../packs/index.ts";
import {
  askedScript,
  type BandResult,
  bandScore,
  checkedLevel,
  dealBand,
  difficultyForLevel,
  firstStep,
  levelCheck,
  type LevelCheckState,
  nextBand,
  SCRIPT_ANSWERS,
  stepCount,
  stepNumber,
  WHERE_ANSWERS,
  wordLevelFor,
} from "./levelCheck.ts";

const pack = await loadPack("ko-en");
const madeUp = await loadMadeUp("ko-en");
const deck = { pack, madeUp };

const pass = (band: 1 | 2 | 3): BandResult => ({
  band,
  known: [],
  real: 10,
  passed: true,
});
const fail = (band: 1 | 2 | 3): BandResult => ({
  band,
  known: [],
  real: 10,
  passed: false,
});

describe("the level check's steps", () => {
  it("asks about the script first on a pack not written in latin letters", () => {
    for (const [id, script] of [
      ["ko-en", "hangul"],
      ["ja-en", "japanese"],
      ["zh-en", "han"],
    ] as const) {
      const shell = getPackShell(id);

      assert.equal(askedScript(shell), script);
      assert.deepEqual(firstStep(shell), { step: "script" });
    }
  });

  it("opens on WHERE ARE YOU? on a latin-script pack", () => {
    for (const id of ["es-en", "fr-en", "pl-en"]) {
      const shell = getPackShell(id);

      assert.equal(askedScript(shell), null);
      assert.deepEqual(firstStep(shell), { step: "where" });
    }
  });

  it("goes on to WHERE ARE YOU? after YES", () => {
    assert.equal(SCRIPT_ANSWERS.yes, null);
    assert.deepEqual(
      levelCheck(deck, { step: "script" }, { type: "readsScript" }),
      { step: "where" },
    );
  });

  it("starts the bands once, however often CONTINUE is pressed (#1397)", () => {
    const begin = { type: "begin", band: 1, seed: "s" } as const;
    const band = levelCheck(deck, { step: "where" }, begin);

    assert.equal(levelCheck(deck, band, { ...begin, seed: "t" }), band);
  });

  it("answers BRAND NEW after NOT YET: EASY, with no word check", () => {
    assert.equal(SCRIPT_ANSWERS.notYet, "brandNew");
    assert.equal(WHERE_ANSWERS[SCRIPT_ANSWERS.notYet], null);
  });

  it("numbers the steps one on when the script is asked", () => {
    const steps = [
      "script",
      "where",
      "band",
      "quick",
      "result",
      "topics",
    ] as const;

    assert.equal(stepCount(true), 4);
    assert.deepEqual(
      steps.map((s) => stepNumber(s, true)),
      [1, 2, 3, 4, null, null],
    );
    assert.equal(stepCount(false), 3);
    assert.deepEqual(
      steps.slice(1).map((s) => stepNumber(s, false)),
      [1, 2, 3, null, null],
    );
  });

  it("counts TOPICS YOU KNOW? as the last step where it follows (#1339)", () => {
    const steps = ["where", "band", "quick", "result", "topics"] as const;

    // The result keeps the quick check's number: DONE comes after the topics.
    assert.equal(stepCount(false, true), 4);
    assert.deepEqual(
      steps.map((s) => stepNumber(s, false, true)),
      [1, 2, 3, 3, 4],
    );
    assert.equal(stepCount(true, true), 5);
    assert.deepEqual(
      (["script", ...steps] as const).map((s) => stepNumber(s, true, true)),
      [1, 2, 3, 4, 4, 5],
    );
  });
});

describe("bandScore", () => {
  it("counts real words tapped, less two for each made-up one", () => {
    assert.equal(bandScore(9, 0), 9);
    assert.equal(bandScore(6, 1), 4);
    assert.equal(bandScore(10, 1), 8);
    assert.equal(bandScore(0, 3), -6);
  });
});

describe("nextBand", () => {
  it("starts at the band the player picked", () => {
    assert.equal(nextBand(2, []), 2);
  });

  it("goes up after a pass", () => {
    assert.equal(nextBand(1, [pass(1)]), 2);
    assert.equal(nextBand(1, [pass(1), pass(2)]), 3);
  });

  it("stops after band 3 is passed", () => {
    assert.equal(nextBand(3, [pass(3)]), null);
  });

  it("stops after a fail that follows a pass", () => {
    assert.equal(nextBand(1, [pass(1), fail(2)]), null);
  });

  it("goes down when the first band fails, until one passes", () => {
    assert.equal(nextBand(2, [fail(2)]), 1);
    assert.equal(nextBand(3, [fail(3)]), 2);
    assert.equal(nextBand(3, [fail(3), fail(2)]), 1);
  });

  it("never shows a band twice: a pass below a failed band stops", () => {
    assert.equal(nextBand(2, [fail(2), pass(1)]), null);
    assert.equal(nextBand(3, [fail(3), pass(2)]), null);
  });

  it("stops when band 1 fails", () => {
    assert.equal(nextBand(1, [fail(1)]), null);
    assert.equal(nextBand(2, [fail(2), fail(1)]), null);
  });
});

describe("checkedLevel", () => {
  it("is the highest band passed, 0 when none", () => {
    assert.equal(checkedLevel([fail(2), pass(1)], 0), 1);
    assert.equal(checkedLevel([pass(1), pass(2), fail(3)], 1), 2);
    assert.equal(checkedLevel([fail(1)], 0), 0);
  });

  it("drops by one at two or more quick check misses", () => {
    assert.equal(checkedLevel([pass(1), pass(2), fail(3)], 2), 1);
    assert.equal(checkedLevel([pass(3)], 5), 2);
    assert.equal(checkedLevel([fail(2), pass(1)], 2), 0);
  });
});

describe("wordLevelFor", () => {
  it("starts new words at 1 with no band passed, 2 after the first, 3 after the second or third", () => {
    assert.deepEqual([0, 1, 2, 3].map(wordLevelFor), [1, 2, 3, 3]);
  });
});

describe("difficultyForLevel", () => {
  it("sets EASY at 0, NORMAL at 1 and HARD at 2 or 3", () => {
    assert.deepEqual([0, 1, 2, 3].map(difficultyForLevel), [
      "easy",
      "normal",
      "hard",
      "hard",
    ]);
  });
});

describe("dealBand", () => {
  const tiles = dealBand(deck, 2, "seed", 0);
  const real = tiles.filter((t) => t.real);

  it("deals 10 of the tier's words and 5 made-up words", () => {
    assert.equal(tiles.length, 15);
    assert.equal(real.length, 10);

    for (const t of real) {
      const word = pack.words.find((w) => w.id === t.id);

      assert.equal(word?.tier, 2, t.id);
      assert.equal(word.target, t.text);
    }

    for (const t of tiles.filter((x) => !x.real)) {
      assert.ok(madeUp.includes(t.text), t.text);
    }
  });

  it("shows no text twice, and mixes the made-up words in", () => {
    assert.equal(new Set(tiles.map((t) => t.text)).size, 15);
    assert.notDeepEqual(
      tiles.map((t) => t.real),
      [...Array<boolean>(10).fill(true), ...Array<boolean>(5).fill(false)],
    );
  });

  it("deals the same band for the same seed", () => {
    assert.deepEqual(dealBand(deck, 2, "seed", 0), tiles);
    assert.notDeepEqual(dealBand(deck, 2, "other", 0), tiles);
  });
});

describe("made-up words across the bands (#1320)", () => {
  // As few as a pack may hold: just enough for every band of a check.
  const few = { pack, madeUp: madeUp.slice(0, LEVEL_CHECK.minMadeUp) };

  /** The made-up words each band of a check by `seed` shows, every real word tapped so all three pass. */
  function bandsMadeUp(seed: string): string[][] {
    const shown: string[][] = [];
    let s = levelCheck(
      few,
      { step: "where" },
      { type: "begin", band: 1, seed },
    );

    while (s.step === "band") {
      shown.push(s.tiles.filter((t) => !t.real).map((t) => t.text));
      s = levelCheck(
        few,
        { ...s, tapped: s.tiles.filter((t) => t.real).map((t) => t.id) },
        { type: "next" },
      );
    }

    return shown;
  }

  it("shows no made-up word on two bands", () => {
    for (let i = 0; i < 200; i++) {
      const shown = bandsMadeUp(String(i));

      assert.equal(shown.length, 3);
      assert.equal(new Set(shown.flat()).size, 3 * LEVEL_CHECK.madeUpTiles);
    }
  });

  it("shows other made-up words, or in another order, for another seed", () => {
    assert.notDeepEqual(bandsMadeUp("a"), bandsMadeUp("b"));
  });
});

/** Taps `real` real words and `fake` made-up ones on the band shown. */
function tap(state: LevelCheckState, real: number, fake: number) {
  assert.equal(state.step, "band");

  const ids = [
    ...state.tiles.filter((t) => t.real).slice(0, real),
    ...state.tiles.filter((t) => !t.real).slice(0, fake),
  ].map((t) => t.id);

  return ids.reduce<LevelCheckState>(
    (s, id) => levelCheck(deck, s, { type: "toggle", id }),
    state,
  );
}

/** Answers the quick check's round right or wrong. */
function answer(state: LevelCheckState, right: boolean) {
  assert.equal(state.step, "quick");

  const round = state.rounds[state.answered];
  const option = (round.options ?? []).find(
    (o) => isRightAnswer(pack, round, o) === right,
  );

  assert.ok(option);

  return levelCheck(deck, state, { type: "answer", option });
}

describe("levelCheck", () => {
  const begin = (band: 1 | 2 | 3) =>
    levelCheck(deck, { step: "where" }, { type: "begin", band, seed: "s" });

  it("unmarks a tile tapped again", () => {
    const band = begin(1);
    const [first] = band.step === "band" ? band.tiles : [];
    const twice = [1, 2].reduce<LevelCheckState>(
      (s) => levelCheck(deck, s, { type: "toggle", id: first.id }),
      band,
    );

    assert.deepEqual(twice.step === "band" && twice.tapped, []);
  });

  it("checks band 1 after band 2 fails, then proves the words tapped there", () => {
    const failed = levelCheck(deck, tap(begin(2), 6, 1), { type: "next" });

    assert.equal(failed.step, "band");
    assert.ok(
      failed.tiles
        .filter((t) => t.real)
        .every((t) => pack.words.find((w) => w.id === t.id)?.tier === 1),
    );
    assert.deepEqual(
      failed.checked.map((b) => [b.band, b.passed]),
      [[2, false]],
    );

    const tapped = tap(failed, 9, 0);
    const known = tapped.step === "band" ? tapped.tapped : [];
    const quick = levelCheck(deck, tapped, { type: "next" });

    assert.equal(quick.step, "quick");
    assert.equal(quick.rounds.length, 5);

    for (const round of quick.rounds) {
      assert.ok(known.includes(round.itemId), round.itemId);
      assert.equal(round.prompt.lang, "ko");
      assert.equal(round.options?.length, 4);
    }

    const result = [true, true, false, true, true].reduce<LevelCheckState>(
      answer,
      quick,
    );

    assert.deepEqual(result.step === "result" && result, {
      step: "result",
      checked: quick.checked,
      level: 1,
      quick: { right: 4, of: 5 },
      madeUpLeft: quick.madeUpLeft,
    });
  });

  it("drops a level at two quick check misses", () => {
    const quick = levelCheck(deck, tap(begin(3), 8, 0), { type: "next" });
    const result = [false, true, false, true, true].reduce<LevelCheckState>(
      answer,
      quick,
    );

    assert.equal(result.step === "result" && result.level, 2);
  });

  it("ends without a quick check when no band passes", () => {
    const result = levelCheck(deck, tap(begin(1), 9, 1), { type: "next" });

    assert.deepEqual(result.step === "result" && result.quick, null);
    assert.equal(result.step === "result" && result.level, 0);
  });

  it("opens TOPICS YOU KNOW? from the result, at the difficulty it set", () => {
    const quick = levelCheck(deck, tap(begin(3), 8, 0), { type: "next" });
    const result = [true, true, true, true, true].reduce<LevelCheckState>(
      answer,
      quick,
    );

    assert.equal(quick.step, "quick");
    assert.deepEqual(levelCheck(deck, result, { type: "topics" }), {
      step: "topics",
      difficulty: "hard",
      madeUpLeft: quick.madeUpLeft,
    });
    assert.equal(levelCheck(deck, quick, { type: "topics" }), quick);
  });
});
