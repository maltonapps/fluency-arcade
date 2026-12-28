/**
 * Unit tests for the sizes of the ARCADE list's tiles (#1331).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { nameSize, TILE, tileSizes } from "./tileSizes.ts";

/** Screens as [width in points, device pixels per point, tiles across]. */
const SCREENS = [
  [320, 3.375, 2],
  [320, 2, 2],
  [360, 3, 2],
  [390, 3, 2],
  [393, 2.75, 2],
  [411.43, 2.625, 2],
  [430, 3, 2],
  [599, 2, 2],
  [600, 1.5, 3],
  [820, 2, 3],
] as const;

const PHONE_NAME = { size: 15, track: 1 };

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

describe("tileSizes", () => {
  it("draws every art pixel as a whole number of device pixels", () => {
    for (const [width, scale] of SCREENS) {
      const { art } = tileSizes({ width, scale, fontScale: 1 });
      const px = (art.width * scale) / 128;

      assert.ok(px >= 1 && near(px, Math.round(px)), `${width} at ${scale}`);
      assert.ok(near(art.height * scale, Math.round(px) * 72));
    }
  });

  it("takes the biggest picture that fits the tile", () => {
    for (const [width, scale] of SCREENS) {
      const { art, room } = tileSizes({ width, scale, fontScale: 1 });

      assert.ok(art.width <= room);
      assert.ok(art.width + 128 / scale > room, `${width} at ${scale}`);
    }
  });

  it("fits two across on a phone and three from 600, and never one more", () => {
    for (const [width, scale, across] of SCREENS) {
      const { tile } = tileSizes({ width, scale, fontScale: 1 });
      // The screen without `Screen`'s two margins of 16.
      const list = width - 32;

      assert.ok(across * tile + (across - 1) * TILE.gap <= list);
      assert.ok((across + 1) * tile + across * TILE.gap > list);
      assert.ok(near(tile * scale, Math.round(tile * scale)));
    }
  });

  it("puts BEST under the difficulty in a tile too narrow for both, or with large text", () => {
    const stacked = (width: number, fontScale: number) =>
      tileSizes({ width, scale: 3, fontScale }).stacked;

    assert.equal(stacked(320, 1), true);
    assert.equal(stacked(390, 1), false);
    assert.equal(stacked(390, 1.3), true);
  });

  it("puts BEST's number over its label where a line of their own is too narrow", () => {
    const inline = (width: number, fontScale: number) =>
      tileSizes({ width, scale: 3, fontScale }).bestInline;

    assert.equal(inline(320, 1), true);
    assert.equal(inline(320, 1.05), false);
    assert.equal(inline(320, 1.3), false);
    assert.equal(inline(390, 1.3), true);
    // Beside the difficulty the number is always over its label.
    assert.equal(inline(390, 1), false);
  });

  it("lets the tiles' text grow by at most 1.3", () => {
    const { fontScale } = tileSizes({ width: 390, scale: 3, fontScale: 2 });

    assert.equal(fontScale, 1.3);
  });
});

describe("tileSizes on a desktop", () => {
  const desktop = (inside: number, upright = false) =>
    tileSizes({
      width: 0,
      scale: 1,
      fontScale: 1,
      wide: { inside, upright },
    });

  it("fits four across, as wide as the website's", () => {
    // 223.9 and 275.9 in a browser.
    assert.ok(Math.abs(desktop(944).tile - 223.9) <= 1);
    assert.ok(Math.abs(desktop(1152).tile - 275.9) <= 1);
    assert.equal(desktop(944).across, 4);
  });

  it("fits three across on an upright tablet", () => {
    // 226.8 on screen at 768 wide, where the step is 1.15.
    assert.equal(desktop(612, true).across, 3);
    assert.ok(Math.abs(desktop(612, true).tile * 1.15 - 226.8) < 2);
  });

  it("fills the tile with its picture, as the website does", () => {
    const { art, room } = desktop(944);

    assert.equal(art.width, room);
    assert.equal(art.height, (room * 72) / 128);
  });

  it("puts BEST on its own line in a tile too narrow for both", () => {
    assert.equal(desktop(944).stacked, false);
    assert.equal(desktop(700).stacked, true);
  });

  it("sets a name bigger than a phone's", () => {
    assert.equal(nameSize("Red pen", desktop(944)), 16);
    assert.equal(nameSize("Red pen", desktop(612, true)), 15);
  });
});

describe("nameSize", () => {
  it("keeps a name that fits at its full size", () => {
    const plain = { fontScale: 1, trackScale: 1, name: PHONE_NAME };

    assert.equal(nameSize("Avalanche run", { room: 152, ...plain }), 15);
    assert.equal(nameSize("Lawinenlauf", { room: 117, ...plain }), 15);
  });

  it("shrinks a word too long for the tile until it fits", () => {
    const size = nameSize("Buchstabensuppe", {
      room: 137,
      fontScale: 1,
      trackScale: 1,
      name: PHONE_NAME,
    });

    assert.ok(size < 15 && 15 * (size * 0.6 + 1) <= 137);
  });

  it("counts letter spacing at the phone's whole text size, which Android doesn't cap", () => {
    const { fontScale, trackScale } = tileSizes({
      width: 320,
      scale: 3.375,
      fontScale: 2,
    });
    const size = nameSize("Lawinenlauf", {
      room: 117,
      fontScale,
      trackScale,
      name: PHONE_NAME,
    });

    assert.ok(size < 15 && 11 * (size * 0.6 * 1.3 + 2) <= 117);
  });

  it("never draws a name under 11", () => {
    const small = {
      room: 60,
      fontScale: 1.25,
      trackScale: 1.25,
      name: PHONE_NAME,
    };

    assert.equal(nameSize("Buchstabensuppe", small) * 1.25, 11);
  });
});
