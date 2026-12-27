/**
 * Unit tests for the short line under DECK's value (#1090): LAST GAME's
 * line names its game only when a game over's link does, since the
 * tables keep a Wordbies or daily run under another minigame's id.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { deckLine } from "./deckLine.ts";

/** The interface text's key for each line, so the test reads which line it is. */
const t = (key: string) => key;
const deck = (words: number) => ({
  words,
  wordDrills: { words },
  sentences: {},
  first: {},
});

describe("deckLine", () => {
  it("says what a deck holds", () => {
    assert.equal(
      deckLine(t, "due", deck(3), null, true),
      "study.board.lines.due",
    );
    assert.equal(
      deckLine(t, "new", deck(3), null, true),
      "study.board.lines.new",
    );
  });

  it("doesn't name LAST GAME's game, which may be kept under another's id", () => {
    assert.equal(
      deckLine(t, "missed", deck(3), null, true),
      "study.board.lines.missed",
    );
  });

  it("names the game a game over's link names", () => {
    const link = { set: "missed" as const, name: "Missed in Wordbies" };

    assert.equal(
      deckLine(t, "missed", deck(3), link, true),
      "Missed in Wordbies",
    );
  });

  it("gives FOCUS TODAY's linked decks their own line, not the link's name", () => {
    for (const set of ["mixed", "slow"] as const) {
      assert.equal(
        deckLine(t, set, deck(3), { set, name: "MIXED UP" }, true),
        `study.board.lines.${set}`,
      );
    }
  });

  it("says when there is no game yet, or the last missed nothing", () => {
    assert.equal(
      deckLine(t, "missed", deck(0), null, false),
      "study.board.noGame",
    );
    assert.equal(
      deckLine(t, "missed", deck(0), null, true),
      "study.board.noneMissed",
    );
  });
});
