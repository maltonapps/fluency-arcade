/**
 * Unit tests for a flashcard's height on a desktop (#1540).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { wideSize } from "../../lib/wideSize.ts";
import { cardHeight, REST } from "./cardHeight.ts";

function at(width: number, height: number) {
  const wide = wideSize(width, height, "menu");

  assert.ok(wide);

  return { card: cardHeight(wide, height), page: height / wide.s };
}

describe("cardHeight", () => {
  it("is the website's where the page has room for it", () => {
    for (const [width, height] of [
      [1024, 768],
      [1440, 900],
      [1920, 1080],
    ] as const) {
      const { card, page } = at(width, height);

      assert.equal(card, Math.min(420, page - REST), `${width}`);
    }

    assert.equal(at(1024, 768).card, 420);
  });

  it("gives way in a short window, so the ratings stay on the page", () => {
    for (const [width, height] of [
      [1280, 800],
      [1366, 608],
    ] as const) {
      const { card, page } = at(width, height);

      assert.ok(card < 420);
      assert.ok(card + REST <= page);
    }
  });

  it("keeps room for a word in the lowest window, where the page scrolls", () => {
    assert.equal(at(844, 390).card, 220);
  });
});
