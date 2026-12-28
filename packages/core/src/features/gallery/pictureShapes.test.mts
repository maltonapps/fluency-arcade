/**
 * Unit tests for a picture's SVG paths (#1455): one per colour, with the
 * pencil's two apart.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ShownCell } from "./paintedCells.ts";
import { pictureShapes } from "./pictureShapes.ts";

const cell = (
  x: number,
  y: number,
  colour: ShownCell["colour"],
  state: ShownCell["state"],
): ShownCell => ({ x, y, colour, state });

describe("pictureShapes", () => {
  it("draws each colour's painted pixels as one path of unit squares", () => {
    const { painted } = pictureShapes([
      cell(0, 0, "ink", "painted"),
      cell(3, 2, "red", "painted"),
      cell(1, 0, "ink", "painted"),
    ]);

    assert.deepEqual(painted, [
      { fill: "#2A2440", d: "M0 0h1v1h-1zM1 0h1v1h-1z" },
      { fill: "#FF4D6D", d: "M3 2h1v1h-1z" },
    ]);
  });

  it("draws the sketched pixels in pencil, each with its darker edge, whatever their colour", () => {
    assert.deepEqual(
      pictureShapes([
        cell(4, 5, "red", "sketched"),
        cell(6, 5, "ink", "sketched"),
      ]),
      {
        pencil: "M4 5h1v1h-1zM6 5h1v1h-1z",
        pencilEdge:
          "M4.875 5h.125v1h-1v-.125h.875zM6.875 5h.125v1h-1v-.125h.875z",
        painted: [],
      },
    );
  });

  it("draws nothing for a blank pixel", () => {
    assert.deepEqual(pictureShapes([cell(4, 5, "red", "blank")]), {
      pencil: "",
      pencilEdge: "",
      painted: [],
    });
  });
});
