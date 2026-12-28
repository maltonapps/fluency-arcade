/**
 * Unit tests for the lesson rows the server takes from what a browser sent
 * (#1480): a known pack, a known topic and a lesson number a topic can have.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { lessonRows } from "./lessonRows.ts";

describe("the lesson rows of what a browser sent", () => {
  it("are one per lesson, each the account's in that pack", () => {
    const own = { userId: "u1", packId: "ko-en" };

    assert.deepEqual(lessonRows("u1", "ko-en", { food: [1, 3], home: [2] }), [
      { ...own, topic: "food", lesson: 1 },
      { ...own, topic: "food", lesson: 3 },
      { ...own, topic: "home", lesson: 2 },
    ]);
  });

  it("are none for a pack that isn't one", () => {
    for (const packId of ["xx-en", "", null, 3, "toString"]) {
      assert.deepEqual(lessonRows("u1", packId, { food: [1] }), []);
    }
  });

  it("leave out an unknown topic and a number no topic has, and keep the rest", () => {
    assert.deepEqual(
      lessonRows("u1", "ko-en", { cars: [1], food: [0, 1.5, "2", 25, 4] }),
      [{ userId: "u1", packId: "ko-en", topic: "food", lesson: 4 }],
    );
    assert.deepEqual(lessonRows("u1", "ko-en", null), []);
  });
});
