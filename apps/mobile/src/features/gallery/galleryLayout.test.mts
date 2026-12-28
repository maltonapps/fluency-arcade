/**
 * Unit tests for the app's gallery sizes (#1455): how many frames go
 * across, and picture pixels that are whole device pixels.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { bigCell, galleryLayout } from "./galleryLayout.ts";

/** Densities seen on phones and tablets, whole and fractional. */
const SCALES = [1.5, 2, 2.625, 2.75, 3, 3.375];

/** What a row of frames takes. */
const rowWidth = ({ columns, frame, gap }: ReturnType<typeof galleryLayout>) =>
  columns * frame + (columns - 1) * gap;

describe("galleryLayout", () => {
  it("puts two frames across on a phone and five once there are 740 of width", () => {
    // The screen's margins and the frames' shadows take 40.
    assert.equal(galleryLayout({ width: 320, scale: 3 }).columns, 2);
    assert.equal(galleryLayout({ width: 779, scale: 2 }).columns, 2);
    assert.equal(galleryLayout({ width: 780, scale: 2 }).columns, 5);
  });

  it("draws the website's pixel sizes at the website's widths", () => {
    assert.equal(galleryLayout({ width: 320, scale: 3 }).cell, 7);
    assert.equal(galleryLayout({ width: 390, scale: 3 }).cell, 8);
    assert.equal(galleryLayout({ width: 768, scale: 2 }).cell, 15);
    assert.equal(galleryLayout({ width: 1280, scale: 2 }).cell, 12);
  });

  it("sets STUDY closer in a phone's frames, not in a tablet's two", () => {
    assert.equal(galleryLayout({ width: 320, scale: 3 }).closeStudy, true);
    assert.equal(galleryLayout({ width: 430, scale: 3 }).closeStudy, true);
    assert.equal(galleryLayout({ width: 768, scale: 2 }).closeStudy, false);
  });

  it("fits every width from 300 to 1366, each picture pixel a whole number of device pixels", () => {
    for (const scale of SCALES) {
      for (let width = 300; width <= 1366; width++) {
        const layout = galleryLayout({ width, scale });
        const device = layout.cell * scale;

        assert.ok(Math.abs(device - Math.round(device)) < 1e-9);
        assert.ok(rowWidth(layout) <= width - 40, `${width} at ${scale}`);
      }
    }
  });
});

describe("bigCell", () => {
  it("is 240 across on a phone, less on one too narrow for it, and 320 on a tablet", () => {
    assert.equal(bigCell({ width: 320, scale: 3 }), 13);
    assert.equal(bigCell({ width: 360, scale: 3 }), 15);
    assert.equal(bigCell({ width: 600, scale: 2 }), 20);
    // 15 × 3.375 = 50.6 device pixels
    assert.equal(bigCell({ width: 390, scale: 3.375 }), 50 / 3.375);
  });
});
