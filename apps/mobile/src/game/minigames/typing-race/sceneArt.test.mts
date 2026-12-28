/**
 * Unit tests for how large Avalanche run's scene draws its art (#1525).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PHONE_ART, waveLeft, wideArt } from "./sceneArt.ts";

describe("wideArt", () => {
  it("draws an art pixel at least 4 pixels wide on a desktop", () => {
    assert.equal(wideArt(1, { width: 1180, height: 300 }).art, 4);
  });

  it("grows by whole pixels to fill a tall scene, as far as 240 art pixels fit across", () => {
    assert.equal(wideArt(1.65, { width: 1800, height: 900 }).art, 7);
    assert.equal(wideArt(1.2, { width: 1440, height: 900 }).art, 6);
  });

  it("shrinks on a narrow window so Stik and the wave stay in view", () => {
    assert.equal(wideArt(1, { width: 560, height: 500 }).art, 2);
  });

  it("has a size before the scene is measured", () => {
    assert.equal(wideArt(1.2, { width: 0, height: 0 }).art, 2);
  });
});

describe("waveLeft", () => {
  it("is just behind Stik with no lead, and the art's range further back at a full one", () => {
    assert.equal(waveLeft(PHONE_ART, 0), 16);
    assert.equal(waveLeft(PHONE_ART, 1), -60);
  });

  it("moves in whole art pixels", () => {
    // Half a lead is 38 pixels back; a third is 25.33, drawn at 25.
    assert.equal(waveLeft(PHONE_ART, 0.5), -22);
    assert.equal(waveLeft(PHONE_ART, 1 / 3), -9);
  });

  it("goes further back in a desktop's wider scene", () => {
    const wide = wideArt(1, { width: 1180, height: 480 });

    assert.equal(waveLeft(wide, 0), 66);
    assert.equal(waveLeft(wide, 1), -52);
  });
});
