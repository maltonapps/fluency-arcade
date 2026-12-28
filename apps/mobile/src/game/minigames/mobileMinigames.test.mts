/**
 * Unit tests for the app's minigames: which an ARCADE card can open (all
 * of them, Listening and Ticket office only where the device can say the
 * language), and that
 * the practice games stay playable from the Wordbook and the daily.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ARCADE_GAMES } from "@fluency-arcade/core/features/arcade/arcadeGames";
import type { Difficulty } from "@fluency-arcade/core/game/types";
import { loadPack } from "@fluency-arcade/core/packs/index";

import {
  APP_ARCADE_GAMES,
  arcadeCardOff,
  MINIGAME_RULES,
  minigamesFor,
} from "./mobileMinigames.ts";

const pack = await loadPack("es-en");

describe("APP_ARCADE_GAMES", () => {
  it("lists the app's games in the website's order, Red pen before Road signs (#1453)", () => {
    assert.deepEqual(APP_ARCADE_GAMES, [
      "wordbies",
      "typing-race",
      "listening",
      "numbers",
      "red-pen",
      "road-signs",
    ]);
    assert.deepEqual(
      ARCADE_GAMES.filter((game) =>
        APP_ARCADE_GAMES.some((known) => known === game),
      ),
      APP_ARCADE_GAMES,
    );
  });
});

describe("arcadeCardOff", () => {
  it("lights every card where the device speaks the language", () => {
    for (const game of APP_ARCADE_GAMES) {
      assert.equal(arcadeCardOff(game, pack, true), false, game);
    }
  });

  it("dims Listening and Ticket office without a voice for the language", () => {
    assert.equal(arcadeCardOff("listening", pack, false), true);
    assert.equal(arcadeCardOff("numbers", pack, false), true);
    assert.equal(arcadeCardOff("typing-race", pack, false), false);
  });

  it("never dims a game that isn't a minigame: it plays any pack's words, voice or not", () => {
    assert.equal(arcadeCardOff("wordbies", pack, false), false);
    assert.equal(arcadeCardOff("road-signs", pack, false), false);
    assert.equal(arcadeCardOff("red-pen", pack, false), false);
  });

  it("dims a game the pack has no content for", () => {
    const empty = { ...pack, words: [], gaps: [] };

    assert.equal(arcadeCardOff("typing-race", empty, true), true);
  });
});

describe("minigamesFor", () => {
  it("still plays the practice games, for the Wordbook and the daily", () => {
    assert.deepEqual(minigamesFor(pack, true), [
      "word-strike",
      "gap-guard",
      "multiple-choice",
      "sentence-building",
      "matching-pairs",
      "typing-race",
      "listening",
      "numbers",
    ]);
  });

  it("plays neither spoken game without a voice for the language", () => {
    const games = minigamesFor(pack, false);

    assert.equal(games.includes("listening"), false);
    assert.equal(games.includes("numbers"), false);
  });
});

describe("Dance-off's rounds", () => {
  const dealt = (difficulty: Difficulty) =>
    MINIGAME_RULES.listening
      .startDraw(pack, { direction: "toTarget", difficulty })
      .next();

  it("says a word at EASY and picks its meaning from four", () => {
    const round = dealt("easy");

    assert.equal(round.spoken, true);
    assert.equal(round.options?.length, 4);
    assert.equal(round.answerLang.code, "en");
  });

  it("builds a sentence from its tiles at NORMAL, and one said only once at HARD (#1251)", () => {
    const normal = dealt("normal");
    const hard = dealt("hard");

    assert.equal(normal.promptKind, "gap");
    assert.ok((normal.options?.length ?? 0) >= 3);
    assert.equal(normal.saidOnce, undefined);
    assert.equal(hard.promptKind, "gap");
    assert.equal(hard.saidOnce, true);
  });
});
