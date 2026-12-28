/**
 * Unit tests for how a story game is kept (#594): its duel record, the lines
 * it got through, the cleared rule and the server's check, run against the
 * Korean pack's At the café.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { duelReducer, type DuelState, initialDuel } from "../../game/duel.ts";
import type { Side } from "../../game/types.ts";
import { loadPack, loadScenes } from "../../packs/index.ts";
import {
  clearedDifficulty,
  isLateStoryRun,
  isStoryRun,
  linesThrough,
  storyRecordOf,
} from "./storyRecord.ts";
import { startStoryDraw, type StoryDifficulty } from "./storyRounds.ts";

const pack = await loadPack("ko-en");
const [cafe] = await loadScenes("ko-en");

/** A story game of the café at this difficulty, its lines lost by these sides in order. */
function play(difficulty: StoryDifficulty, losers: Side[]): DuelState {
  const draw = startStoryDraw(pack, cafe, difficulty);
  let state = initialDuel(draw.next(), {
    minigame: "word-strike",
    storyLines: 4,
  });

  state = duelReducer(state, { type: "countdown" });
  state = duelReducer(state, { type: "start", round: state.round, at: 0 });

  for (const [i, loser] of losers.entries()) {
    state = duelReducer(state, {
      type: "resolve",
      loser,
      reason: loser === "rival" ? "correct" : "wrong",
      given: "x",
      at: 100 * (i + 1),
    });

    if (!state.outcome?.gameOver) {
      state = duelReducer(state, {
        type: "next",
        round: draw.next(),
        at: 100 * (i + 1) + 50,
      });
    }
  }

  return state;
}

const record = (difficulty: StoryDifficulty, state: DuelState) =>
  storyRecordOf(
    "id",
    { packId: "ko-en", sceneId: cafe.id, difficulty },
    state,
    1000,
  );

describe("linesThrough", () => {
  it("counts every line played while a heart is left", () => {
    assert.equal(linesThrough(play("easy", ["rival", "you", "rival"])), 3);
    assert.equal(
      linesThrough(play("easy", ["rival", "you", "rival", "rival"])),
      4,
    );
  });

  it("leaves out the line the last heart broke on", () => {
    assert.equal(linesThrough(play("easy", ["you", "rival", "you", "you"])), 3);
  });
});

describe("storyRecordOf", () => {
  it("keeps a story duel of its difficulty and scene", () => {
    const r = record("medium", play("medium", ["rival", "rival"]));

    assert.equal(r.mode, "story");
    assert.equal(r.minigameId, "story-medium");
    assert.equal(r.sceneId, "cafe");
    assert.equal(r.direction, null);
    assert.equal(r.stageReached, 2);
  });

  it("counts an Easy or Hard line against every item it uses, staged by its YOU line", () => {
    const r = record("hard", play("hard", ["rival", "you"]));

    assert.deepEqual(
      r.rounds.map((x) => [x.itemId, x.promptId, x.promptKind, x.stage]),
      [
        ["커피.coffee", "cafe.2", "toTarget", 1],
        ["주다.give", "cafe.2", "toTarget", 1],
        ["시원하다.cool", "cafe.4", "toTarget", 2],
        ["커피.coffee", "cafe.4", "toTarget", 2],
        ["주다.give", "cafe.4", "toTarget", 2],
      ],
    );
    assert.deepEqual(
      r.rounds.map((x) => x.outcome),
      ["correct", "correct", "wrong", "wrong", "wrong"],
    );
  });

  it("counts a Medium line against its gapped item only", () => {
    assert.equal(record("medium", play("medium", ["rival"])).rounds.length, 1);
  });
});

describe("isStoryRun", () => {
  const cleared = record(
    "easy",
    play("easy", ["rival", "you", "rival", "you"]),
  );

  it("takes a game the scene could have dealt", () => {
    assert.ok(isStoryRun(cleared, cafe, 3));
    assert.ok(
      isStoryRun(record("hard", play("hard", ["you", "you", "you"])), cafe, 3),
    );
  });

  it("refuses a line the scene doesn't have or an item its line doesn't use", () => {
    const [first, ...rest] = cleared.rounds;

    for (const bad of [
      { ...first, promptId: "cafe.1" },
      { ...first, promptId: "cafe.9" },
      { ...first, itemId: "메뉴.menu" },
      { ...first, promptKind: "toTarget" as const },
      { ...first, stage: 2 },
    ]) {
      assert.ok(!isStoryRun({ ...cleared, rounds: [bad, ...rest] }, cafe, 3));
    }
  });

  it("refuses lines reached that its misses can't give", () => {
    assert.ok(!isStoryRun({ ...cleared, stageReached: 3 }, cafe, 3));
    const lost = record("easy", play("easy", ["you", "you", "you"]));

    assert.ok(!isStoryRun({ ...lost, stageReached: 4 }, cafe, 3));
  });
});

describe("isLateStoryRun", () => {
  const won = record(
    "medium",
    play("medium", ["rival", "you", "rival", "you"]),
  );
  const lost = record("easy", play("easy", ["rival", "you", "you", "you"]));
  const late = (run: typeof won, sceneId = "cafe") =>
    isLateStoryRun(run, pack, sceneId, 3);
  /** `won` with its round at `index` changed. */
  const withRound = (
    index: number,
    change: Partial<(typeof won.rounds)[number]>,
  ) => ({
    ...won,
    rounds: won.rounds.map((r, i) => (i === index ? { ...r, ...change } : r)),
  });

  it("takes a game of any difficulty, cleared, lost or left", () => {
    assert.ok(late(won));
    assert.ok(late(lost));
    assert.ok(late(record("hard", play("hard", ["you", "rival"]))));
  });

  it("refuses another game or a round of another difficulty's kind", () => {
    assert.ok(!late({ ...won, minigameId: "word-strike" }));
    assert.ok(!late({ ...won, minigameId: "story-hard" }));
    assert.ok(!late(withRound(1, { promptKind: "toTarget" })));
  });

  it("refuses stages that don't run from 1 with none left out", () => {
    assert.ok(!late({ ...won, rounds: won.rounds.slice(1) }));
    assert.ok(!late({ ...won, rounds: won.rounds.toSpliced(1, 1) }));
    assert.ok(!late(withRound(0, { stage: 0 })));
  });

  it("refuses more misses than hearts, or lines got through that its misses can't give", () => {
    assert.ok(
      !late({
        ...won,
        rounds: won.rounds.map((r) => ({ ...r, outcome: "wrong" as const })),
        stageReached: 3,
      }),
    );
    assert.ok(!late({ ...won, stageReached: 3 }));
    assert.ok(!late({ ...lost, stageReached: 4 }));
  });

  it("takes lines and items today's scene doesn't have, and a scene that is gone", () => {
    const moved = withRound(3, { promptId: "cafe.11", itemId: "메뉴.menu" });

    assert.ok(late(moved));
    assert.ok(!isStoryRun(moved, cafe, 3));
    assert.ok(
      late(
        {
          ...won,
          rounds: won.rounds.map((r) => ({
            ...r,
            promptId: r.promptId.replace("cafe", "gone"),
          })),
        },
        "gone",
      ),
    );
  });

  it("refuses a prompt that isn't a numbered line of the scene it names", () => {
    assert.ok(!late(won, "train"));

    for (const promptId of [
      "cafe",
      "cafe.",
      "cafe.0",
      "cafe.02",
      "cafe.2.5",
      "cafe.x",
      "cafes.2",
      "커피.coffee",
    ]) {
      assert.ok(!late(withRound(0, { promptId })), promptId);
    }
  });

  it("refuses a stage that names two lines", () => {
    const [first, ...rest] = lost.rounds;

    assert.equal(rest[0].stage, first.stage);
    assert.ok(
      !late({ ...lost, rounds: [{ ...first, promptId: "cafe.1" }, ...rest] }),
    );
  });

  it("refuses lines out of order or played twice", () => {
    assert.ok(!late(withRound(1, { promptId: "cafe.1" })));
    assert.ok(!late(withRound(1, { promptId: won.rounds[0].promptId })));
  });

  it("takes a retired item and refuses one the pack never had", () => {
    const { itemId } = won.rounds[0];
    const retired = {
      ...pack,
      words: pack.words.map((w) =>
        w.id === itemId ? { ...w, retired: true as const } : w,
      ),
    };

    assert.ok(isLateStoryRun(won, retired, "cafe", 3));
    assert.ok(!late(withRound(0, { itemId: "없다.nope" })));
  });
});

describe("clearedDifficulty", () => {
  const row = (minigameId: string, stageReached: number) => ({
    minigameId,
    stageReached,
  });

  it("is the hardest difficulty a game got through every YOU line at", () => {
    assert.equal(
      clearedDifficulty(
        [row("story-hard", 3), row("story-easy", 4), row("story-medium", 4)],
        4,
      ),
      "medium",
    );
  });

  it("is null when no game got through the last line", () => {
    assert.equal(clearedDifficulty([row("story-hard", 3)], 4), null);
    assert.equal(clearedDifficulty([], 4), null);
  });
});
