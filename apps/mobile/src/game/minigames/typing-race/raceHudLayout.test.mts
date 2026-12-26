import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { de } from "@fluency-arcade/core/i18n/de";
import { en } from "@fluency-arcade/core/i18n/en";
import { es } from "@fluency-arcade/core/i18n/es";
import { fr } from "@fluency-arcade/core/i18n/fr";
import { ja } from "@fluency-arcade/core/i18n/ja";
import { ko } from "@fluency-arcade/core/i18n/ko";
import { pl } from "@fluency-arcade/core/i18n/pl";
import { zh } from "@fluency-arcade/core/i18n/zh";

import { raceHudLayout } from "./raceHudLayout.ts";

const LANGS = { de, en, es, fr, ja, ko, pl, zh };

/** The bar between BACK and sound on a phone `width` wide, with a best unless told. */
const on = (
  width: number,
  lang: keyof typeof LANGS,
  { scale = 1, best = true } = {},
) => {
  const { race } = LANGS[lang];

  return raceHudLayout({
    room: width - 106,
    scale,
    unit: race.wpm,
    accuracy: race.accuracy.replace("{n}", "100"),
    best: best ? race.best.replace("{n}", "888") : null,
  });
};

describe("raceHudLayout", () => {
  it("keeps the best under the accuracy at 411dp, where the widest figures fit", () => {
    for (const lang of ["de", "en", "es", "fr", "ja", "ko", "zh"] as const) {
      assert.deepEqual(on(411, lang), { narrow: false, stacked: false }, lang);
    }
  });

  it("gives the best its own line where the widest figures don't fit beside it, before they are reached", () => {
    for (const lang of ["de", "fr", "en"] as const) {
      assert.equal(on(360, lang).narrow, true, lang);
      assert.equal(on(320, lang).narrow, true, lang);
      assert.equal(on(411, lang, { scale: 1.4 }).narrow, true, lang);
    }
  });

  it("puts a unit under its figure only where it can't stand beside it", () => {
    assert.equal(on(320, "pl").stacked, true);
    assert.equal(on(411, "pl").stacked, false);

    for (const lang of ["de", "en", "es", "fr", "ja", "ko"] as const) {
      assert.equal(on(320, lang).stacked, false, lang);
    }
  });

  it("makes room for a best only when there is one", () => {
    assert.equal(on(411, "pl").narrow, true);
    assert.equal(on(411, "pl", { best: false }).narrow, false);
  });
});
