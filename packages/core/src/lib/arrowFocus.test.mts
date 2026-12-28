/**
 * Unit tests for moving focus with the arrow keys by where things sit on
 * screen (the hub's cards, a word bank, a Matching pairs board, …).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { arrowTarget } from "./arrowFocus.ts";

/** A box on screen, and the name the test knows it by. */
const box = (
  item: string,
  left: number,
  top: number,
  width = 80,
  height = 40,
) => ({
  item,
  box: { left, top, width, height },
});

describe("arrowTarget", () => {
  // Two columns of two tiles, as a board lays them out.
  const grid = [
    box("topLeft", 0, 0),
    box("topRight", 100, 0),
    box("bottomLeft", 0, 50),
    box("bottomRight", 100, 50),
  ];
  const from = (name: string, key: string, items = grid) => {
    const here = items.find((b) => b.item === name);

    assert.ok(here);

    return arrowTarget(
      key,
      here.box,
      items.filter((b) => b !== here),
    );
  };

  it("moves to the tile beside it", () => {
    assert.equal(from("topLeft", "ArrowRight"), "topRight");
    assert.equal(from("topRight", "ArrowLeft"), "topLeft");
  });

  it("moves to the nearest tile above or below", () => {
    assert.equal(from("topLeft", "ArrowDown"), "bottomLeft");
    assert.equal(from("bottomRight", "ArrowUp"), "topRight");
  });

  it("stays put at the edge", () => {
    assert.equal(from("topLeft", "ArrowLeft"), undefined);
    assert.equal(from("topLeft", "ArrowUp"), undefined);
  });

  it("moves to the first of two tiles as near as each other, whatever part of a pixel they are off by", () => {
    // The hub's DAILY beside LESSONS over WORDBOOK (#1416).
    const items = [
      box("daily", 0, 0, 80, 100),
      box("lessons", 100, 0, 80, 45),
      box("wordbook", 100, 54.98, 80, 45),
    ];

    assert.equal(from("daily", "ArrowRight", items), "lessons");
  });

  it("moves sideways only to a tile more beside than above or below", () => {
    const items = [box("topLeft", 0, 0), box("farBelow", 100, 200)];

    assert.equal(from("topLeft", "ArrowRight", items), undefined);
  });

  it("goes by centres, so boxes of different sizes still line up", () => {
    // A wide card above two narrow ones: down goes to the one under its middle.
    const items = [
      box("wide", 0, 0, 300, 60),
      box("left", 0, 80, 100, 60),
      box("middle", 100, 80, 100, 60),
      box("right", 200, 80, 100, 60),
    ];

    assert.equal(from("wide", "ArrowDown", items), "middle");
    assert.equal(from("left", "ArrowUp", items), "wide");
  });

  it("ignores every other key", () => {
    assert.equal(from("topLeft", "Enter"), undefined);
    assert.equal(from("topLeft", "a"), undefined);
  });
});
