/**
 * Unit tests for how the phone app opens a solo duel: which right
 * answers in a practice duel show COMEBACK (#1394).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { duelReducer } from "@fluency-arcade/core/game/duel";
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
