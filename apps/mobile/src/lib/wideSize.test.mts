/**
 * Unit tests for a browser window's desktop sizes (#1525).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { wideSize } from "./wideSize.ts";

describe("wideSize", () => {
  it("is null under 600 wide, where a phone's layout stays", () => {
    assert.equal(wideSize(599, 900), null);
    assert.notEqual(wideSize(600, 900), null);
  });

  it("steps up with the window as the website's --s does", () => {
    const step = (width: number, height: number) => wideSize(width, height)?.s;

    assert.equal(step(1366, 608), 1);
    assert.equal(step(768, 1024), 1.15);
    assert.equal(step(1280, 800), 1.2);
    assert.equal(step(1440, 900), 1.4);
    assert.equal(step(1920, 1080), 1.65);
    assert.equal(step(2560, 1440), 2);
  });

  it("is upright only for a tablet held upright, under 1200 wide", () => {
    assert.equal(wideSize(768, 1024)?.upright, true);
    assert.equal(wideSize(1024, 768)?.upright, false);
    assert.equal(wideSize(1200, 1600)?.upright, false);
  });
});
