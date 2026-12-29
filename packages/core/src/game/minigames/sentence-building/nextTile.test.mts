/**
 * Unit tests for where the keys go in Sentence building's word bank (#1537).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { nextTile } from "./nextTile.ts";

describe("nextTile", () => {
  it("goes on to the next tile still to place", () => {
    assert.equal(nextTile(4, [0], 0), 1);
    assert.equal(nextTile(4, [1, 0], 0), 2);
  });

  it("goes round to the first one left after the last tile", () => {
    assert.equal(nextTile(4, [0, 3], 3), 1);
  });

  it("is none once every tile is placed", () => {
    assert.equal(nextTile(2, [1, 0], 0), undefined);
  });
});
