/**
 * Unit tests for where PLAY leads: the game app's address, saying which
 * course and game the player picked.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { playUrl } from "./playUrl.ts";

const app = "https://play.example.com";

describe("playUrl", () => {
  it("names the course", () => {
    assert.equal(
      playUrl(app, { packId: "ko-en" }),
      "https://play.example.com/?course=ko-en",
    );
  });

  it("names the game by the slug its page has", () => {
    assert.equal(
      playUrl(app, { packId: "ko-en", game: "typing-race" }),
      "https://play.example.com/?course=ko-en&game=avalanche-run",
    );
  });

  it("names a grammar point, whatever letters its id has", () => {
    assert.equal(
      playUrl(app, { packId: "ko-en", game: "typing-race", grammarId: "a&b" }),
      "https://play.example.com/?course=ko-en&game=avalanche-run&grammar=a%26b",
    );
  });
});
