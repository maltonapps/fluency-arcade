/**
 * Unit tests for reading the website's PLAY links (#1525).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { readPlayLink } from "./playLink.ts";

describe("readPlayLink", () => {
  it("reads the course, the game by its slug, and the grammar point", () => {
    assert.deepEqual(
      readPlayLink("?course=ko-en&game=avalanche-run&grammar=g-topic"),
      { course: "ko-en", game: "typing-race", grammar: "g-topic" },
    );
  });

  it("takes a game's id as well as its slug", () => {
    assert.equal(readPlayLink("?game=typing-race").game, "typing-race");
  });

  it("ignores a missing or unknown value, keeping the others", () => {
    assert.deepEqual(readPlayLink(""), {
      course: null,
      game: null,
      grammar: null,
    });
    assert.deepEqual(readPlayLink("?course=xx-en&game=avalanche-run"), {
      course: null,
      game: "typing-race",
      grammar: null,
    });
    assert.deepEqual(readPlayLink("?course=ko-en&game=toString&grammar="), {
      course: "ko-en",
      game: null,
      grammar: null,
    });
  });
});
