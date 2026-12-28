/**
 * Unit tests for the ARCADE list's cards (#823): where each opens, their
 * names and lines, how a card shows an account's best, and what a
 * screen reader says for one (#1331).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Translator } from "../../game/minigames/minigameName.ts";
import { arcadeRoute, bestPlate, cardText, tileLabel } from "./arcadeCards.ts";

/** A translator that writes the key, and its values after it. */
const t = ((key: string, values?: object) =>
  values ? `${key} ${JSON.stringify(values)}` : key) as Translator;

describe("arcadeRoute", () => {
  it("opens a game's own route, or the minigame's ready screen", () => {
    assert.equal(arcadeRoute("wordbies"), "/wordbies");
    assert.equal(arcadeRoute("road-signs"), "/road-signs");
    assert.equal(arcadeRoute("red-pen"), "/red-pen");
    assert.equal(arcadeRoute("typing-race"), "/play/typing-race");
    assert.equal(arcadeRoute("listening"), "/play/listening");
    assert.equal(arcadeRoute("numbers"), "/play/numbers");
  });
});

describe("cardText", () => {
  it("names Listening's card Dance-off, with the web's line (#1118)", () => {
    assert.deepEqual(cardText(t, "listening"), [
      "modes.listening",
      "arcadePage.lines.listening",
    ]);
  });

  it("keeps the web's names and lines for Wordbies and Ticket office", () => {
    assert.deepEqual(cardText(t, "wordbies"), [
      "wordbies.name",
      "arcadePage.lines.wordbies",
    ]);
    assert.deepEqual(cardText(t, "numbers"), [
      "modes.numbers",
      "arcadePage.lines.numbers",
    ]);
  });

  it("names Road signs' card, with the web's line (#1452)", () => {
    assert.deepEqual(cardText(t, "road-signs"), [
      "roadSigns.title",
      "arcadePage.lines.road-signs",
    ]);
  });

  it("names Red pen's card, with the web's line (#1453)", () => {
    assert.deepEqual(cardText(t, "red-pen"), [
      "redPen.title",
      "arcadePage.lines.red-pen",
    ]);
  });

  it("names Typing race's card Avalanche run, with the web's line (#1187)", () => {
    assert.deepEqual(cardText(t, "typing-race"), [
      "modes.typing-race",
      "arcadePage.lines.typing-race",
    ]);
  });
});

describe("bestPlate", () => {
  it("shows a best score as four digits", () => {
    assert.deepEqual(bestPlate("wordbies", 140), {
      score: "0140",
      wpm: false,
    });
    assert.deepEqual(bestPlate("listening", 0), { score: "0000", wpm: false });
    assert.deepEqual(bestPlate("numbers", 480), { score: "0480", wpm: false });
  });

  it("shows Typing race's best as its words per minute", () => {
    assert.deepEqual(bestPlate("typing-race", 48), { score: "48", wpm: true });
  });
});

describe("tileLabel", () => {
  it("says the name, line, difficulty and best", () => {
    assert.equal(
      tileLabel(t, "wordbies", { difficulty: "easy", best: 140, note: null }),
      "wordbies.name. arcadePage.lines.wordbies difficulty.names.easy. arcadePage.best 140.",
    );
  });

  it("says Typing race's best in words per minute", () => {
    assert.equal(
      tileLabel(t, "typing-race", { difficulty: "hard", best: 48, note: null }),
      "modes.typing-race. arcadePage.lines.typing-race difficulty.names.hard. arcadePage.best 48 arcadePage.bestUnit.",
    );
  });

  it("says no best until it loads, or if it cannot be read", () => {
    assert.equal(
      tileLabel(t, "wordbies", {
        difficulty: "easy",
        best: undefined,
        note: null,
      }),
      "wordbies.name. arcadePage.lines.wordbies difficulty.names.easy.",
    );
  });

  it("says a spoken game needs sound", () => {
    assert.equal(
      tileLabel(t, "listening", { difficulty: "normal", best: 0, note: null }),
      "modes.listening. arcadePage.lines.listening difficulty.names.normal. arcadePage.best 0. arcadePage.needsSound.",
    );
  });

  it("keeps a dimmed game's line, says why and leaves out its best", () => {
    assert.equal(
      tileLabel(t, "numbers", {
        difficulty: "easy",
        best: 480,
        note: "No Korean voice on this device.",
      }),
      "modes.numbers. arcadePage.lines.numbers No Korean voice on this device. difficulty.names.easy. arcadePage.needsSound.",
    );
  });
});
