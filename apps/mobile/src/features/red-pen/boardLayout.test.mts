/**
 * Unit tests for Red pen's classroom in the app (#1453): where the board,
 * the wall and the floor go on each size of screen.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { wideSize } from "../../lib/wideSize.ts";
import { BORDER } from "../../theme/theme.ts";
import { boardLayout, sceneMin } from "./boardLayout.ts";

const at = (width: number, height: number, screenHeight: number) =>
  boardLayout({ width, height, screenHeight, scale: 2, tablet: width > 500 });

describe("boardLayout", () => {
  it("fills a phone's scene between a strip of wall and the floor", () => {
    const layout = at(390, 560, 780);

    assert.deepEqual([layout.top, layout.bottom, layout.floor], [80, 36, 36]);
    assert.equal(layout.wall, true);
    assert.equal(layout.stik, true);
    assert.equal(layout.rows, 3);
    // 390 less the scene's margins, the frame and the board's padding.
    assert.equal(layout.roomWidth, 330);
  });

  it("gives the wall to the board under 440 high", () => {
    assert.equal(at(320, 440, 640).wall, true);

    const low = at(320, 439, 640);

    assert.equal(low.wall, false);
    assert.equal(low.top, 0);
  });

  it("makes the tiles bigger from 600 high", () => {
    assert.deepEqual(
      [at(411, 599, 840).tileHeight, at(411, 600, 840).tileHeight],
      [44, 52],
    );
  });

  it("drops Stik and the floor on a screen under 620 high, and the time runs the board's whole width", () => {
    const short = at(320, 430, 619);

    assert.equal(short.stik, false);
    assert.equal(short.floor, 0);
    assert.equal(short.timeInset, 0);
    assert.equal(at(320, 430, 620).stik, true);
    assert.equal(at(320, 430, 620).timeInset, 80);
  });

  it("puts a tablet's board in the middle, over the floor, with two rows of tiles", () => {
    const layout = at(712, 800, 1000);

    assert.equal(layout.art, 3);
    assert.equal(layout.rows, 2);
    assert.equal(layout.tileHeight, 56);
    assert.equal(layout.top, layout.bottom);
    assert.ok(layout.bottom >= layout.floor);
    assert.equal(layout.timeInset, 0);
  });

  it("is never too low for the board: the scene is as tall as it at least", () => {
    for (const [width, screenHeight] of [
      [320, 568],
      [320, 640],
      [552, 960],
      [712, 1000],
    ]) {
      const min = sceneMin({
        screenHeight,
        scale: 2,
        tablet: width > 500,
      });
      const { top, bottom, boardMin } = at(width, min, screenHeight);

      assert.ok(top >= 0, String(width));
      assert.ok(min - top - bottom >= boardMin, String(width));
    }
  });

  it("draws an art pixel in whole device pixels", () => {
    const { art } = boardLayout({
      width: 411,
      height: 560,
      screenHeight: 890,
      scale: 2.625,
      tablet: false,
    });

    assert.equal(art, 5 / 2.625);
  });
});

/** A browser window's classroom, its scene `height` tall. */
function inWindow(width: number, screenHeight: number, height: number) {
  const wide = wideSize(width, screenHeight);

  assert.ok(wide);

  return boardLayout({
    width: wide.inside * wide.s - 2 * BORDER,
    height,
    screenHeight,
    scale: 1,
    tablet: true,
    upright: wide.upright,
  });
}

describe("boardLayout on a desktop", () => {
  it("gives Stik his own place left of the board, the board 860 wide at most in the middle", () => {
    const layout = inWindow(1280, 800, 560);

    assert.equal(layout.beside, true);
    assert.equal(layout.art, 3);
    // The scene is 1224 wide.
    assert.equal(layout.margin, (1224 - 860) / 2);
    assert.equal(layout.timeInset, 0);
    // The floor's 54, less 30.
    assert.deepEqual([layout.stikLeft, layout.stikBottom], [12, 24]);
  });

  it("keeps Stik's place clear where the board can't be 860 wide", () => {
    const layout = inWindow(1024, 768, 520);

    assert.equal(layout.beside, true);
    assert.equal(layout.margin, 150);
  });

  it("has an upright tablet's arrangement in a tall window, and in one too narrow for the sentence beside Stik", () => {
    for (const layout of [
      inWindow(768, 1024, 760),
      inWindow(620, 500, 300),
      inWindow(860, 720, 460),
    ]) {
      assert.equal(layout.beside, false);
      assert.deepEqual(
        [layout.stikLeft, layout.stikBottom],
        [0, 5 * layout.art],
      );
    }
  });

  it("leaves a phone and a tablet as they are", () => {
    for (const layout of [at(390, 560, 780), at(712, 800, 1000)]) {
      assert.equal(layout.beside, false);
      assert.equal(layout.stikLeft, 0);
      assert.equal(layout.stikBottom, 5 * layout.art);
    }
  });
});
