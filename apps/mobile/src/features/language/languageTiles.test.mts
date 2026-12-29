/**
 * Unit tests for the flag tiles' sizes on a desktop (#1535). The numbers are
 * the website's own, measured in a browser and divided by its size step.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { languageTiles, tilesHeight } from "./languageTiles.ts";

const DESKTOP = { inside: 944, upright: false };

describe("languageTiles", () => {
  it("has four across on a desktop and three on an upright tablet", () => {
    assert.deepEqual(
      [languageTiles(7, DESKTOP).across, languageTiles(7, DESKTOP).width],
      [4, 160],
    );
    assert.deepEqual(
      [
        languageTiles(7, { inside: 612, upright: true }).across,
        languageTiles(7, { inside: 612, upright: true }).width,
      ],
      [3, 160],
    );
  });

  it("has bigger tiles for four languages or fewer, two across on an upright tablet", () => {
    const wider = { inside: 1152, upright: false };

    assert.equal(languageTiles(4, wider).width, 218);
    assert.equal(languageTiles(4, { inside: 612, upright: true }).across, 2);
  });

  it("narrows the tiles where the window can't fit them", () => {
    // 156.7 on screen at 600 wide, where the step is 1.15.
    const { width } = languageTiles(7, { inside: 465.7, upright: true });

    assert.ok(Math.abs(width - 136.3) < 5, String(width));
    assert.ok(3 * width + 2 * 17.6 + 10 <= 465.7);
  });

  it("puts one language's tile alone, in the middle", () => {
    assert.equal(languageTiles(1, DESKTOP).across, 1);
  });

  it("is as tall as the website's rows", () => {
    // 353.4 in a browser at 1024x768, with its two rows of seven tiles.
    const height = tilesHeight(7, languageTiles(7, DESKTOP));

    assert.ok(Math.abs(height - 353.4) < 2, String(height));
  });
});
