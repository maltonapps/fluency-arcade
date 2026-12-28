/**
 * Unit tests for whose game a save is: the session's account, only when the
 * game was played as it.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { playedAs } from "./playedAs.ts";

describe("playedAs", () => {
  it("is the session's account for a game played as it", () => {
    assert.equal(playedAs("ana", "ana"), "ana");
  });

  it("is nobody once another account has signed in since", () => {
    assert.equal(playedAs("ben", "ana"), null);
  });

  it("is nobody once signed out", () => {
    assert.equal(playedAs(null, "ana"), null);
  });

  it("is nobody for a game that names no account", () => {
    assert.equal(playedAs("ana", undefined), null);
    assert.equal(playedAs(null, null), null);
  });
});
