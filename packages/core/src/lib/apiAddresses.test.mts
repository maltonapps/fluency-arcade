/**
 * Unit tests for the API's addresses: each is the one installed phone apps
 * already call, with ids and lists escaped.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  bestAddress,
  breakdownAddress,
  dailyAddress,
  dueAddress,
  duelsAddress,
  gameOverAddress,
  lessonsAddress,
  missedAddress,
  playerLangAddress,
  premiumAddress,
  progressAddress,
  storyAddress,
  studyAddress,
  studyDealAddress,
  trainingAddress,
  trainingTodayAddress,
  usernameAddress,
  wordbookAddress,
  wordStatsAddress,
} from "./apiAddresses.ts";

describe("the account's addresses", () => {
  it("name no pack", () => {
    assert.equal(playerLangAddress(), "/api/account/player-lang");
    assert.equal(premiumAddress(), "/api/account/premium");
    assert.equal(usernameAddress(), "/api/account/username");
    assert.equal(duelsAddress(), "/api/duels");
  });
});

describe("a pack's addresses", () => {
  const addresses = [
    [dailyAddress, "daily"],
    [dueAddress, "due"],
    [lessonsAddress, "lessons"],
    [storyAddress, "story"],
    [studyDealAddress, "study/deal"],
    [trainingAddress, "training"],
    [trainingTodayAddress, "training/today"],
    [wordbookAddress, "wordbook"],
  ] as const;

  for (const [address, path] of addresses) {
    it(`name the pack, escaped: ${path}`, () => {
      assert.equal(address("ko-en"), `/api/packs/ko-en/${path}`);
      assert.equal(
        address("한국/en.x"),
        `/api/packs/%ED%95%9C%EA%B5%AD%2Fen.x/${path}`,
      );
    });
  }

  it("name a best score's game", () => {
    assert.equal(
      bestAddress("ko-en", "word-strike"),
      "/api/packs/ko-en/bests/word-strike",
    );
    assert.equal(
      bestAddress("한.en", "낱말/a.b"),
      "/api/packs/%ED%95%9C.en/bests/%EB%82%B1%EB%A7%90%2Fa.b",
    );
  });

  it("name the word whose stats they are", () => {
    assert.equal(
      wordStatsAddress("ko-en", "사람.person"),
      "/api/packs/ko-en/words/%EC%82%AC%EB%9E%8C.person/stats",
    );
    assert.equal(
      wordStatsAddress("한.en", "a/b?c"),
      "/api/packs/%ED%95%9C.en/words/a%2Fb%3Fc/stats",
    );
  });

  it("list a game's missed items in order", () => {
    assert.equal(
      gameOverAddress("ko-en", ["사람.person", "a&b=c d"]),
      "/api/packs/ko-en/game-over?item=%EC%82%AC%EB%9E%8C.person&item=a%26b%3Dc%20d",
    );
    assert.equal(
      gameOverAddress("한.en", ["cat"]),
      "/api/packs/%ED%95%9C.en/game-over?item=cat",
    );
  });

  it("list the prompt kinds whose missed items are asked for", () => {
    assert.equal(
      missedAddress("ko-en", ["toTarget", "gap"]),
      "/api/packs/ko-en/missed?kind=toTarget&kind=gap",
    );
    assert.equal(
      missedAddress("한.en", ["typing"]),
      "/api/packs/%ED%95%9C.en/missed?kind=typing",
    );
    // Ticket office asks no prompt kind.
    assert.equal(missedAddress("ko-en", []), "/api/packs/ko-en/missed?");
  });

  it("name the study shelf's linked deck only when there is one", () => {
    assert.equal(studyAddress("ko-en", null), "/api/packs/ko-en/study");
    assert.equal(
      studyAddress("한.en", "slow"),
      "/api/packs/%ED%95%9C.en/study?deck=slow",
    );
  });

  it("name the Progress page's window and breakdown", () => {
    assert.equal(
      progressAddress("한.en", "4w"),
      "/api/packs/%ED%95%9C.en/progress?window=4w",
    );
    assert.equal(
      breakdownAddress("한.en", "all", "difficulty"),
      "/api/packs/%ED%95%9C.en/progress/breakdown?window=all&by=difficulty",
    );
  });
});
