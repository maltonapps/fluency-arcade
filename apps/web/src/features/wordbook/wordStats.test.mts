/**
 * Unit tests for the word stats the browser fetches for an opened Wordbook row.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { retryWordStats, WordStatsError } from "./wordStats.ts";

describe("retryWordStats", () => {
  it("retries a dropped connection or a server error once", () => {
    assert.equal(retryWordStats(0, new TypeError("Failed to fetch")), true);
    assert.equal(retryWordStats(0, new WordStatsError(500)), true);
    assert.equal(retryWordStats(1, new WordStatsError(500)), false);
  });

  it("never retries a guest or an unknown item, which won't change", () => {
    assert.equal(retryWordStats(0, new WordStatsError(401)), false);
    assert.equal(retryWordStats(0, new WordStatsError(404)), false);
  });
});
