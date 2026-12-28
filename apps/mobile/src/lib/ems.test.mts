/**
 * Unit tests for a letter's estimated width in the words font.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ems } from "./ems.ts";

describe("ems", () => {
  it("is a whole em for Japanese and Chinese letters", () => {
    assert.deepEqual(["あ", "タ", "語"].map(ems), [1, 1, 1]);
  });

  it("is a whole em for their marks too, which the system's font draws as wide (#1453)", () => {
    assert.deepEqual(["。", "、", "ー", "？", "！"].map(ems), [1, 1, 1, 1, 1]);
  });

  it("is about half an em for a Latin letter or mark", () => {
    assert.deepEqual(["a", "."].map(ems), [0.55, 0.55]);
  });
});
