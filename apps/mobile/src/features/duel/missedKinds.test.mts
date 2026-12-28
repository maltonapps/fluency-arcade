/**
 * Unit tests for the missed lists OFFLINE PLAY saves: the prompt kinds each
 * game asks its missed items by, once each.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { missedKindsAsked } from "./missedKinds.ts";

describe("missedKindsAsked", () => {
  it("has what every game asks, in every direction and way of answering", () => {
    assert.deepEqual(missedKindsAsked(), [
      // Word Strike, Wordbies and Dance-off's words.
      ["toTarget"],
      ["toBase"],
      // Gap Guard, Sentence building and Dance-off's sentences.
      ["gap"],
      // Multiple choice.
      ["toTarget", "toBase"],
      // Matching pairs.
      ["matchToTarget", "matchToBase"],
      // Avalanche run.
      ["typing"],
    ]);
  });
});
