// An opened row is revealed once, at open, in the list's own scroll box, and
// only when it won't fit where it is (#381).
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { revealRow, revealTop } from "./revealRow.ts";

describe("revealTop", () => {
  const view = { top: 100, height: 400 };

  it("leaves a row that fits where it is", () => {
    assert.equal(revealTop(view, { top: 120, height: 300 }), null);
    assert.equal(revealTop(view, { top: 100, height: 400 }), null);
  });

  it("lifts a row that runs past the bottom just enough to show it all", () => {
    assert.equal(revealTop(view, { top: 400, height: 200 }), 200);
  });

  it("brings a row cut off at the top down to its top", () => {
    assert.equal(revealTop(view, { top: 80, height: 100 }), 80);
  });

  it("shows the top of a row taller than the list", () => {
    assert.equal(revealTop(view, { top: 300, height: 463 }), 300);
    assert.equal(revealTop(view, { top: 50, height: 463 }), 50);
  });
});

/** A list 356px tall, 100px down the screen with a 3px top border, scrolled to 200. */
function fakeList() {
  const scrolls: number[] = [];
  const list = {
    scrollTop: 200,
    clientHeight: 356,
    clientTop: 3,
    getBoundingClientRect: () => ({ top: 100 }),
    scrollTo: ({ top }: { top: number }) => {
      scrolls.push(top);
      list.scrollTop = top;
    },
  };

  return { list, scrolls };
}

describe("revealRow", () => {
  it("scrolls once to show the opened row's full height", () => {
    const { list, scrolls } = fakeList();

    // 300 on screen is 197px into the view: 197 + 260 runs 101px past 356.
    revealRow(list, { top: 300, height: 260 });

    assert.deepEqual(scrolls, [301]);
  });

  it("leaves the list still when the opened row fits", () => {
    const { list, scrolls } = fakeList();

    revealRow(list, { top: 120, height: 260 });

    assert.deepEqual(scrolls, []);
  });
});
