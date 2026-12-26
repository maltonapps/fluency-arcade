/**
 * Unit tests for what gets recorded for an account: duels and best scores
 * go by the session, not by the account's best scores having loaded.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  accountOf,
  bestIn,
  GUEST,
  sendsBest,
  sendsDuel,
  signedIn,
  withBest,
  withBests,
} from "./accountProgress.ts";

const fresh = signedIn(GUEST, "ana");
const loaded = withBests(fresh, "ko", { "word-strike": 12 });

describe("sendsDuel", () => {
  it("sends nothing for a guest", () => {
    assert.equal(sendsDuel(accountOf(GUEST), 3), false);
  });

  it("sends a signed-in account's duel before its bests load (or if they never do)", () => {
    assert.equal(sendsDuel(accountOf(fresh), 3), true);
  });

  it("keeps no duel with no rounds", () => {
    assert.equal(sendsDuel(accountOf(loaded), 0), false);
  });
});

describe("sendsBest", () => {
  it("sends nothing for a guest", () => {
    assert.equal(sendsBest(GUEST, "ko", "word-strike", 30), false);
  });

  it("sends a score while the bests are unknown: the server keeps the higher", () => {
    assert.equal(sendsBest(fresh, "ko", "word-strike", 5), true);
  });

  it("sends a score while another pack's bests are loaded", () => {
    assert.equal(sendsBest(loaded, "es", "word-strike", 5), true);
  });

  it("sends only a score that beats the loaded best", () => {
    assert.equal(sendsBest(loaded, "ko", "word-strike", 12), false);
    assert.equal(sendsBest(loaded, "ko", "word-strike", 13), true);
    assert.equal(sendsBest(loaded, "ko", "gap-guard", 1), true);
  });

  it("never sends a score of 0", () => {
    assert.equal(sendsBest(fresh, "ko", "word-strike", 0), false);
  });
});

describe("bestIn", () => {
  it("has no best for a guest, nor while the bests are unknown", () => {
    assert.equal(bestIn(GUEST, "ko", "word-strike"), null);
    assert.equal(bestIn(fresh, "ko", "word-strike"), null);
    assert.equal(bestIn(loaded, "es", "word-strike"), null);
  });

  it("reads a loaded best, 0 for a minigame never played", () => {
    assert.equal(bestIn(loaded, "ko", "word-strike"), 12);
    assert.equal(bestIn(loaded, "ko", "gap-guard"), 0);
  });
});

describe("signedIn", () => {
  it("keeps bests already loaded", () => {
    assert.equal(bestIn(signedIn(loaded, "ana"), "ko", "word-strike"), 12);
  });

  it("drops another account's bests", () => {
    const switched = signedIn(loaded, "ben");

    assert.equal(accountOf(switched), "ben");
    assert.equal(bestIn(switched, "ko", "word-strike"), null);
  });
});

describe("withBest", () => {
  it("leaves another account's bests alone (switched while it was sent)", () => {
    assert.equal(withBest(loaded, "ben", "ko", "word-strike", 20), loaded);
  });

  it("raises the loaded best, never lowers it", () => {
    assert.equal(
      bestIn(
        withBest(loaded, "ana", "ko", "word-strike", 20),
        "ko",
        "word-strike",
      ),
      20,
    );
    assert.equal(
      bestIn(
        withBest(loaded, "ana", "ko", "word-strike", 3),
        "ko",
        "word-strike",
      ),
      12,
    );
  });

  it("leaves a guest a guest", () => {
    assert.equal(withBest(GUEST, "ana", "ko", "word-strike", 20), GUEST);
  });
});

describe("withBests", () => {
  it("holds the loaded pack's bests", () => {
    assert.equal(bestIn(loaded, "ko", "word-strike"), 12);
    assert.equal(
      bestIn(withBests(loaded, "es", {}), "ko", "word-strike"),
      null,
    );
  });

  it("does nothing for a guest (signed out while loading)", () => {
    assert.equal(withBests(GUEST, "ko", { "word-strike": 12 }), GUEST);
  });
});
