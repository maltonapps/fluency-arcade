/**
 * Unit tests for the hub's sizes on a desktop (#1535). The numbers are the
 * website's own, measured in a browser in screen pixels.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { wideSize } from "../../lib/wideSize.ts";
import { hubSizes } from "./hubSizes.ts";

const ENGLISH = ["STORY", "ARCADE", "DAILY", "TRAINING", "LESSONS", "WORDBOOK"];

/** The sizes in screen pixels, as a browser measures them. */
function onScreen(width: number, height: number, names = ENGLISH) {
  const wide = wideSize(width, height, "menu");

  assert.ok(wide);

  const { icon, name, half } = hubSizes({ width, height, wide, names });

  return {
    icon: icon * wide.s,
    name: name * wide.s,
    halfIcon: half.icon * wide.s,
    halfName: half.name * wide.s,
  };
}

const near = (actual: number, expected: number, within = 1.5) => {
  assert.ok(
    Math.abs(actual - expected) <= within,
    `${actual} is not ${expected}`,
  );
};

describe("hubSizes", () => {
  it("draws the cards' pictures and names as big as the website's", () => {
    for (const [width, height, icon, name, halfIcon, halfName] of [
      [1024, 768, 119.3, 27, 63.6, 23.9],
      [1280, 800, 150, 34, 80.5, 30],
      [1920, 1080, 180, 40.8, 99, 36],
    ] as const) {
      const sizes = onScreen(width, height);

      near(sizes.icon, icon);
      near(sizes.name, name);
      near(sizes.halfIcon, halfIcon);
      near(sizes.halfName, halfName);
    }
  });

  it("makes the pictures smaller in a short window, and leaves the names", () => {
    const sizes = onScreen(1366, 608);

    near(sizes.icon, 98);
    near(sizes.halfIcon, 64.2, 3);
    near(sizes.name, 27.2);
  });

  it("has a row's sizes on an upright tablet, with the half cards' pictures as tall as the row leaves", () => {
    near(onScreen(768, 1024).icon, 82.8);
    near(onScreen(768, 1024).name, 32.2);
    near(onScreen(768, 1024).halfIcon, 79, 3);
  });

  it("shrinks every name to fit the longest, as the website does for German and Polish", () => {
    near(onScreen(1024, 768, ["STORY", "VOKABELHEFT"]).name, 20.2);
    near(onScreen(1024, 768, ["STORY", "VOKABELHEFT"]).halfName, 20.2);
    near(onScreen(1024, 768, ["HISTORIA", "SŁOWNICZEK"]).name, 22.3);
  });

  it("counts a Japanese letter as a whole em", () => {
    assert.ok(
      onScreen(1024, 768, ["トレーニング"]).halfName <
        onScreen(1024, 768, ["LECONS"]).halfName,
    );
  });
});
