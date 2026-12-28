/**
 * Unit tests for the modes a browser may send to word history (#452, #525):
 * a solo duel or a story game (#594). Bot games are gone, though old bot rows still read
 * (`DUEL_MODES`).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { SENT_MODES } from "./sentMode.ts";

describe("the modes a browser may send", () => {
  it("are solo and story, never bot", () => {
    assert.deepEqual([...SENT_MODES], ["solo", "story"]);
  });
});
