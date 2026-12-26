import assert from "node:assert/strict";
import { test } from "node:test";

import { isNarrow, textScaleIn } from "./narrowText.ts";

test("text that fills a 320-wide row doesn't grow there, whatever the row's fixed parts", () => {
  assert.equal(textScaleIn(320, 0), 1);
  assert.equal(textScaleIn(320, 106), 1);
});

test("on a wider phone the text grows only into the width gained, so a full row stays full", () => {
  for (const width of [360, 411]) {
    const text = 320 - 106;

    assert.equal(106 + text * textScaleIn(width, 106), width);
  }
});

test("text never shrinks below its own size on a screen under 320 wide", () => {
  assert.equal(textScaleIn(280, 106), 1);
});

test("a phone is narrow under 360 wide, and a wider one with text large enough to leave it no more room", () => {
  assert.equal(isNarrow(320, 1), true);
  assert.equal(isNarrow(360, 1), false);
  assert.equal(isNarrow(360, 1.5), true);
  assert.equal(isNarrow(411, 1), false);
  assert.equal(isNarrow(411, 1.5), true);
});
