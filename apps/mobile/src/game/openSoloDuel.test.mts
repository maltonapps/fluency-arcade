/**
 * Unit tests for how the phone app opens a solo duel: which right
 * answers in a practice duel show COMEBACK (#1394), after a save that failed
 * too (#1396).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isUnsaved } from "@fluency-arcade/core/features/duel/gameSave";
import { duelReducer, type DuelState } from "@fluency-arcade/core/game/duel";
import { multipleChoiceRules } from "@fluency-arcade/core/game/minigames/multiple-choice/multipleChoiceRounds";
import type { MinigameOptions } from "@fluency-arcade/core/game/types";
import { loadPack } from "@fluency-arcade/core/packs/index";

import { openSoloDuel } from "./openSoloDuel.ts";

const pack = await loadPack("es-en");
const [met, unmet] = pack.words
  .filter((w) => w.retired !== true)
  .map((w) => w.id);
const opts: MinigameOptions = { direction: "toTarget", difficulty: "easy" };
const roundOf = (itemId: string) => {
  const draw = multipleChoiceRules.startPracticeDraw?.(pack, opts, [itemId]);

  assert.ok(draw);

  return draw.next();
};

/** A practice duel whose first round, on `itemId`, is answered right; `missed` is the account's missed list, null when it couldn't be read. */
function answered(itemId: string, missed: string[] | null) {
  const opened = openSoloDuel(pack, multipleChoiceRules, opts, {
    practice: true,
    daily: null,
    story: null,
  });
  const read = missed
    ? duelReducer(opened, { type: "loadLastMissed", itemIds: missed })
    : opened;
  const counting = duelReducer(read, { type: "countdown" });
  const playing = duelReducer(counting, {
    type: "start",
    round: roundOf(itemId),
    at: 0,
  });

  return duelReducer(playing, {
    type: "resolve",
    loser: "rival",
    reason: "correct",
    at: 1,
  });
}

describe("a daily training's set", () => {
  it("costs no heart for a wrong answer, and ends once each of its words is asked", () => {
    const play = (state: DuelState, itemId: string, at: number) =>
      duelReducer(
        duelReducer(state, { type: "start", round: roundOf(itemId), at }),
        { type: "resolve", loser: "you", reason: "wrong", at: at + 1 },
      );
    const opened = openSoloDuel(pack, multipleChoiceRules, opts, {
      practice: false,
      daily: null,
      story: null,
      training: [met],
    });
    const over = duelReducer(
      play(duelReducer(opened, { type: "countdown" }), met, 0),
      { type: "next", round: roundOf(met), at: 2 },
    );

    assert.equal(over.phase, "gameOver");
    assert.equal(over.hearts.you, over.maxHearts);
  });
});

describe("a practice duel's COMEBACK", () => {
  it("shows for a word the account last missed", () => {
    assert.equal(answered(met, [met]).outcome?.comeback, true);
  });

  it("doesn't show for a word the account never met", () => {
    assert.equal(answered(unmet, [met]).outcome?.comeback, false);
  });

  it("doesn't show when the missed list couldn't be read", () => {
    assert.equal(answered(unmet, null).outcome?.comeback, false);
  });
});

describe("START AGAIN after a practice duel that wasn't saved", () => {
  /** The duel over with `unmet` answered right and `met` missed, its save failed. */
  const unsaved = (): DuelState => {
    const right = answered(unmet, []);
    const next = duelReducer(right, {
      type: "next",
      round: roundOf(met),
      at: 2,
    });
    const lost = duelReducer(
      { ...next, hearts: { ...next.hearts, you: 1 } },
      { type: "resolve", loser: "you", reason: "wrong", at: 3 },
    );
    const over = duelReducer(lost, { type: "gameOver" });

    return duelReducer(over, {
      type: "save",
      step: "failed",
      game: over.startedAt,
      best: null,
    });
  };

  /** Whether a right answer on `itemId` in the next duel shows COMEBACK. */
  const comebackNext = (over: DuelState, itemId: string) => {
    const playing = duelReducer(duelReducer(over, { type: "countdown" }), {
      type: "start",
      round: roundOf(itemId),
      at: 10,
    });

    return duelReducer(playing, {
      type: "resolve",
      loser: "rival",
      reason: "correct",
      at: 11,
    }).outcome?.comeback;
  };

  it("shows COMEBACK for the word just missed, not for the one never missed", () => {
    const over = unsaved();

    assert.equal(isUnsaved(over), true);
    assert.equal(comebackNext(over, met), true);
    assert.equal(comebackNext(over, unmet), false);
  });

  it("shows the same once TRY AGAIN saves it and the missed list is read again, with no new best", () => {
    const over = unsaved();
    const saved = duelReducer(over, {
      type: "save",
      step: "done",
      game: over.startedAt,
      best: null,
    });
    const read = duelReducer(saved, { type: "loadLastMissed", itemIds: [met] });

    assert.deepEqual([isUnsaved(read), read.newBest], [false, false]);
    assert.equal(comebackNext(read, met), true);
    assert.equal(comebackNext(read, unmet), false);
  });
});
