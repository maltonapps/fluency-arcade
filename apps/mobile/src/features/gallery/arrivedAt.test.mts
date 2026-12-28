/**
 * Unit tests for the gallery's new pixels drawing in (#1455).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { arrivedAt } from "./arrivedAt.ts";

describe("arrivedAt", () => {
  it("spreads a picture's new pixels evenly over 1.2 seconds, the first at once", () => {
    assert.equal(arrivedAt(4, 0), 1);
    assert.equal(arrivedAt(4, 299), 1);
    assert.equal(arrivedAt(4, 300), 2);
    assert.equal(arrivedAt(4, 900), 4);
    assert.equal(arrivedAt(256, 600), 129);
  });

  it("has them all in at the end, however late the clock reads", () => {
    assert.equal(arrivedAt(256, 1200), 256);
    assert.equal(arrivedAt(7, 5000), 7);
  });

  it("has none when nothing is new", () => {
    assert.equal(arrivedAt(0, 0), 0);
    assert.equal(arrivedAt(0, 1200), 0);
  });
});
