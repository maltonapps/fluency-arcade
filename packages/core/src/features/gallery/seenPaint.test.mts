/**
 * Unit tests for the gallery's last-seen paint (#1292): what the browser or
 * the phone stored at the last visit, read back whole or not at all.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseSeen, seenKey, seenText } from "./seenPaint.ts";

describe("parseSeen", () => {
  it("reads back what seenText wrote", () => {
    const seen = {
      food: { painted: 180, sketched: 232 },
      "free-time": { painted: 0, sketched: 0 },
    };

    assert.deepEqual(parseSeen(seenText(seen)), seen);
  });

  it("is a first visit when nothing is stored or it can't be read", () => {
    assert.deepEqual(parseSeen(null), {});
    assert.deepEqual(parseSeen(""), {});
    assert.deepEqual(parseSeen("{oops"), {});
    assert.deepEqual(parseSeen("[1,2]"), {});
    assert.deepEqual(parseSeen("null"), {});
    assert.deepEqual(parseSeen("7"), {});
  });

  it("drops a topic whose counts aren't two pixel counts, the pencil at or past the paint", () => {
    const raw = JSON.stringify({
      food: [3, 5],
      home: [5, 3],
      people: [1],
      body: "1,2",
      travel: [1.5, 2],
      town: [-1, 2],
      work: [0, 257],
      shopping: [256, 256],
      nature: null,
      "free-time": [0, "4"],
    });

    assert.deepEqual(parseSeen(raw), {
      food: { painted: 3, sketched: 5 },
      shopping: { painted: 256, sketched: 256 },
    });
  });

  it("ignores a key that isn't a topic", () => {
    assert.deepEqual(parseSeen('{"sport":[1,2],"food":[1,2]}'), {
      food: { painted: 1, sketched: 2 },
    });
  });
});

describe("seenKey", () => {
  it("keeps each account's and each language's last visit apart, under the web's own key", () => {
    assert.equal(seenKey("ada", "es-en"), "word-duel:gallery:ada:es-en");
    assert.notEqual(seenKey("ada", "es-en"), seenKey("bob", "es-en"));
    assert.notEqual(seenKey("ada", "es-en"), seenKey("ada", "ko-en"));
  });
});
