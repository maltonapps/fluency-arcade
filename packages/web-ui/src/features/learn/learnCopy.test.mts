/**
 * Unit tests for the language pages' counts: a count of 1,000 or more reads
 * with a thousands separator, like every other pack-sized count in the game.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { en, type InterfaceText } from "@fluency-arcade/core/i18n/en";
import { createTranslator } from "use-intl";

const messages: InterfaceText = en;
const t = createTranslator({ locale: "en", messages });

describe("language page counts", () => {
  it("groups the lead line's counts", () => {
    assert.equal(
      t("learn.words", { n: 1035, language: "Spanish" }),
      "1,035 Spanish words",
    );
    assert.equal(t("learn.sentences", { n: 1200 }), "1,200 sentences");
  });

  it("groups a difficulty's count and its screen-reader name", () => {
    assert.equal(t("learn.tierCount", { n: 1035 }), "1,035");
    assert.equal(t("learn.wordsCount", { n: 1035 }), "1,035 words");
  });

  it("leaves a count under 1,000 as it was", () => {
    assert.equal(
      t("learn.words", { n: 998, language: "Korean" }),
      "998 Korean words",
    );
  });
});

describe("language page and share copy", () => {
  it("describes stages and the player's own hearts, with no rival", () => {
    assert.equal(
      t("learn.lead", { counts: "1,035 Spanish words" }),
      "Play arcade word games with 1,035 Spanish words. Right answers take you up a stage; a wrong one breaks a heart.",
    );
    assert.doesNotMatch(JSON.stringify(en.seo), /rival/i);
  });
});
