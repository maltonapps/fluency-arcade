/**
 * Unit test for the Wordbook as it is sent: no answer times in it.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { withoutTimes } from "./withoutTimes.ts";

describe("withoutTimes", () => {
  it("leaves each word's average time and too-slow count out of every group, the misses still adding up", () => {
    const entry = {
      itemId: "a",
      averageMs: 2411,
      misses: 6,
      timeouts: 3,
      kinds: [
        { kind: "toTarget", right: 4, wrong: 1, timeouts: 2, run: 0 },
        { kind: "gap", right: 1, wrong: 2, timeouts: 1, run: 1 },
      ],
    };
    const sent = {
      itemId: "a",
      averageMs: null,
      misses: 6,
      timeouts: 0,
      kinds: [
        { kind: "toTarget", right: 4, wrong: 3, timeouts: 0, run: 0 },
        { kind: "gap", right: 1, wrong: 3, timeouts: 0, run: 1 },
      ],
    };
    const groups = { due: [entry], learning: [], new: [], solid: [entry] };

    assert.deepEqual(withoutTimes({ groups, whole: true }), {
      groups: { due: [sent], learning: [], new: [], solid: [sent] },
      whole: true,
    });
  });
});
