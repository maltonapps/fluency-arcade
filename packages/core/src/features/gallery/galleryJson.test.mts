/**
 * Unit tests for reading the gallery route's answer.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { galleryFromJson } from "./galleryJson.ts";

const FOOD = { topic: "food", words: 40, met: 12, painted: 3 };
const HOME = { topic: "home", words: 30, met: 0, painted: 0 };

describe("galleryFromJson", () => {
  it("reads each topic's words, in the order sent", () => {
    assert.deepEqual(galleryFromJson({ topics: [HOME, FOOD] }), [HOME, FOOD]);
  });

  it("leaves out a topic it doesn't know, as from a newer API", () => {
    assert.deepEqual(
      galleryFromJson({ topics: [{ ...HOME, topic: "space" }, FOOD] }),
      [FOOD],
    );
  });

  it("is null for an answer that doesn't read", () => {
    for (const json of [
      null,
      "nope",
      {},
      { topics: {} },
      { topics: [null] },
      { topics: [{ ...FOOD, words: "40" }] },
      { topics: [{ ...FOOD, met: undefined }] },
      { topics: [{ ...FOOD, painted: null }] },
    ]) {
      assert.equal(galleryFromJson(json), null, JSON.stringify(json));
    }
  });
});
