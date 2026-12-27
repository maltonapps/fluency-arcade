/**
 * Unit tests for the coach bubble's chat-style arrival, in both apps.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { COACH } from "../../config/game.ts";
import {
  charMs,
  firstPhase,
  fitsBeside,
  phaseStep,
  tipChars,
  typedChars,
  typedSplit,
} from "./coachPhase.ts";

describe("firstPhase", () => {
  // The web's server HTML must keep the loading dots until hydration, so a
  // tip that is there on the first render waits at `hold` rather than
  // opening early (#928).
  it("holds at the dots when the tip is there on the first render", () => {
    assert.equal(firstPhase("tip"), "hold");
  });

  it("shows the dots while there is no tip yet", () => {
    assert.equal(firstPhase(null), "dots");
  });
});

describe("charMs", () => {
  it("types a short tip at the fixed rate", () => {
    assert.equal(charMs(10), COACH.charMs);
  });

  it("caps a long tip's typing at the most it may take", () => {
    assert.equal(charMs(100) * 100, COACH.typeMaxMs);
  });
});

describe("phaseStep", () => {
  it("opens once the dots have been up their minimum time", () => {
    assert.deepEqual(
      phaseStep("hold", { still: false, chars: 10, dotsMs: 200 }),
      ["open", COACH.dotsMinMs - 200],
    );
  });

  it("opens straight away when the dots have been up long enough", () => {
    assert.deepEqual(
      phaseStep("hold", { still: false, chars: 10, dotsMs: 5000 }),
      ["open", 0],
    );
  });

  // No load to wait out: the web opens at once after hydration, and the app
  // the same, so the two never drift.
  it("opens at once when the tip was there on the first render", () => {
    assert.deepEqual(
      phaseStep("hold", { still: false, chars: 10, dotsMs: null }),
      ["open", 0],
    );
  });

  it("types in once the bubble has opened", () => {
    assert.deepEqual(
      phaseStep("open", { still: false, chars: 10, dotsMs: 0 }),
      ["typing", COACH.openMs],
    );
  });

  it("is done once every character and the button are in", () => {
    assert.deepEqual(
      phaseStep("typing", { still: false, chars: 10, dotsMs: 0 }),
      ["done", 10 * COACH.charMs + COACH.buttonDelayMs + COACH.buttonMs],
    );
  });

  // Reduced motion: the dots still hold their minimum time, then the whole tip shows.
  it("shows the whole tip after the dots with reduced motion", () => {
    assert.deepEqual(phaseStep("hold", { still: true, chars: 10, dotsMs: 0 }), [
      "done",
      COACH.dotsMinMs,
    ]);
  });
});

describe("typedChars", () => {
  it("shows the first character as typing starts", () => {
    assert.equal(typedChars(0, 10), 1);
  });

  it("adds a character each charMs", () => {
    assert.equal(typedChars(COACH.charMs * 3, 10), 4);
  });

  it("never shows more characters than the tip has", () => {
    assert.equal(typedChars(60_000, 10), 10);
  });
});

describe("tipChars", () => {
  it("counts the copy's and the word's letters, a letter and its accent as one", () => {
    assert.equal(
      tipChars(["Hi ", { text: "cafe\u0301", lang: "fr", dir: "ltr" }]),
      7,
    );
  });
});

describe("typedSplit", () => {
  const word = { text: "gato", lang: "es", dir: "ltr" } as const;

  it("shows the first characters typed and keeps the rest", () => {
    assert.deepEqual(typedSplit(["Try ", word], 6), [
      ["Try ", ""],
      ["ga", "to"],
    ]);
  });

  it("keeps every piece unseen before typing", () => {
    assert.deepEqual(typedSplit(["Try ", word], 0), [
      ["", "Try "],
      ["", "gato"],
    ]);
  });
});

describe("fitsBeside", () => {
  it("keeps the button beside a short tip and puts it under a long one", () => {
    assert.equal(fitsBeside(["Sign in and I'll keep your stats."]), true);
    assert.equal(fitsBeside(["x".repeat(80)]), false);
  });

  it("doesn't count the pack word, so loading it never moves the button", () => {
    const copy = "y".repeat(40);
    const word = (text: string) => ({ text, lang: "ko", dir: "ltr" as const });

    assert.equal(
      fitsBeside([copy, word("a")]),
      fitsBeside([copy, word("abcdefghijklmnop")]),
    );
  });
});
