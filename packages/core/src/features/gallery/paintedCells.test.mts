/**
 * Unit tests for how a picture fills (#1292): the painted and sketched
 * cut-offs from a topic's words, and each pixel's state.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  freshCount,
  paintCutOffs,
  paintedCells,
  shownCells,
  wordStates,
} from "./paintedCells.ts";
import { paintOrder } from "./paintOrder.ts";

const cut = (words: number, met: number, painted: number) =>
  paintCutOffs({ words, met, painted });

describe("paintCutOffs", () => {
  it("leaves the canvas blank when no word is met", () => {
    assert.deepEqual(cut(44, 0, 0), { painted: 0, sketched: 0 });
  });

  it("paints the share of the words that are SOLID, rounded down", () => {
    // 256 × 31 ÷ 44 = 180.4, 256 × 40 ÷ 44 = 232.7
    assert.deepEqual(cut(44, 40, 31), { painted: 180, sketched: 232 });
  });

  it("sketches a pixel for one met word", () => {
    // 256 × 1 ÷ 81 = 3.2
    assert.deepEqual(cut(81, 1, 0), { painted: 0, sketched: 3 });
  });

  it("paints at least one pixel once a word is SOLID, however many words the topic has", () => {
    assert.equal(cut(600, 1, 1).painted, 1);
  });

  it("sketches at least one pixel once a word is met, however many words the topic has", () => {
    assert.deepEqual(cut(600, 1, 0), { painted: 0, sketched: 1 });
  });

  it("sketches at least one pixel past the painted ones while a met word isn't SOLID", () => {
    // Both shares round down to 2 pixels.
    assert.deepEqual(cut(1000, 11, 10), { painted: 2, sketched: 3 });
  });

  it("never finishes the picture early", () => {
    assert.equal(cut(44, 43, 43).painted, 250);
    assert.equal(cut(44, 44, 43).painted, 250);
    assert.equal(cut(600, 600, 599).painted, 255);
  });

  it("finishes the picture when every word is SOLID", () => {
    assert.deepEqual(cut(44, 44, 44), { painted: 256, sketched: 256 });
    assert.deepEqual(cut(1, 1, 1), { painted: 256, sketched: 256 });
  });

  it("sketches the whole canvas once every word is met", () => {
    assert.deepEqual(cut(44, 44, 0), { painted: 0, sketched: 256 });
    assert.deepEqual(cut(600, 600, 599), { painted: 255, sketched: 256 });
  });

  it("keeps a pixel blank while a word is never met", () => {
    assert.equal(cut(44, 43, 0).sketched, 250);
    // The painted share rounds down to 255, and the last pixel waits for the last word.
    assert.deepEqual(cut(600, 599, 598), { painted: 255, sketched: 255 });
  });

  it("never sketches below the painted pixels", () => {
    for (const words of [1, 2, 29, 44, 112, 256, 257, 600]) {
      for (let met = 0; met <= words; met++) {
        for (const painted of [0, 1, Math.floor(met / 2), met - 1, met]) {
          if (painted < 0 || painted > met) {
            continue;
          }

          const at = cut(words, met, painted);

          assert.ok(at.sketched >= at.painted, `${String(words)} words`);
          assert.ok(at.sketched <= 256);
          assert.equal(at.painted === 256, painted === words);
          assert.equal(at.painted === 0, painted === 0);
          assert.equal(at.sketched === 0, met === 0);
        }
      }
    }
  });

  it("is a blank canvas for a topic with no words", () => {
    assert.deepEqual(cut(0, 0, 0), { painted: 0, sketched: 0 });
  });
});

describe("paintedCells", () => {
  const order = paintOrder("food");

  it("paints the first pixels in paint order, sketches the next and leaves the rest blank", () => {
    const cells = paintedCells("food", { painted: 3, sketched: 5 }, null);

    assert.deepEqual(
      cells.map(({ x, y, colour }) => ({ x, y, colour })),
      order,
    );
    assert.deepEqual(
      cells.slice(0, 6).map((cell) => cell.state),
      ["painted", "painted", "painted", "sketched", "sketched", "blank"],
    );
    assert.ok(cells.slice(6).every((cell) => cell.state === "blank"));
  });

  it("draws nothing new on a first visit", () => {
    const cells = paintedCells("food", { painted: 3, sketched: 5 }, null);

    assert.ok(cells.every((cell) => cell.newAt === null));
  });

  it("numbers the pixels beyond the last visit's, in paint order", () => {
    const cells = paintedCells(
      "food",
      { painted: 3, sketched: 6 },
      { painted: 1, sketched: 4 },
    );

    assert.deepEqual(
      cells.slice(0, 7).map((cell) => cell.newAt),
      // Painted since: 1 and 2. Still pencil: 3. Sketched since: 4 and 5.
      [null, 0, 1, null, 2, 3, null],
    );
  });

  it("keeps what each new pixel was at the last visit, to draw under it until it arrives", () => {
    const cells = paintedCells(
      "food",
      { painted: 3, sketched: 6 },
      { painted: 1, sketched: 4 },
    );

    assert.deepEqual(
      cells.slice(0, 7).map((cell) => cell.was),
      [
        "painted",
        "sketched",
        "sketched",
        "sketched",
        "blank",
        "blank",
        "blank",
      ],
    );
  });

  it("has every pixel as it is now on a first visit", () => {
    const cells = paintedCells("food", { painted: 3, sketched: 5 }, null);

    assert.ok(cells.every((cell) => cell.was === cell.state));
  });

  it("draws nothing new when a word left SOLID: its pixels are back in pencil", () => {
    const cells = paintedCells(
      "food",
      { painted: 2, sketched: 6 },
      { painted: 4, sketched: 6 },
    );

    assert.ok(cells.every((cell) => cell.newAt === null));
    assert.deepEqual(
      cells.slice(0, 4).map((cell) => cell.state),
      ["painted", "painted", "sketched", "sketched"],
    );
  });
});

describe("shownCells", () => {
  // Painted 2 then 4, sketched 5 then 6: pixels 2, 3 (painted) and 5 (sketched) are new.
  const cells = paintedCells(
    "food",
    { painted: 4, sketched: 6 },
    { painted: 2, sketched: 5 },
  );
  const states = (arrived: number) =>
    shownCells(cells, arrived)
      .slice(0, 7)
      .map((cell) => cell.state);

  it("shows each new pixel as it was until it arrives, in their order", () => {
    const [P, S, B] = ["painted", "sketched", "blank"];

    assert.deepEqual(states(0), [P, P, S, S, S, B, B]);
    assert.deepEqual(states(1), [P, P, P, S, S, B, B]);
    assert.deepEqual(states(2), [P, P, P, P, S, B, B]);
    assert.deepEqual(states(3), [P, P, P, P, S, S, B]);
  });

  it("counts the new pixels", () => {
    assert.equal(freshCount(cells), 3);
    assert.equal(
      freshCount(paintedCells("food", { painted: 4, sketched: 6 }, null)),
      0,
    );
  });
});

describe("wordStates", () => {
  it("splits a topic's words into painted, sketched and blank", () => {
    assert.deepEqual(wordStates({ words: 44, met: 40, painted: 31 }), {
      painted: 31,
      sketched: 9,
      blank: 4,
    });
  });
});
