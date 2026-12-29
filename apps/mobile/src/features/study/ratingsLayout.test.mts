/**
 * Unit tests for how the four ratings stand under a flashcard (#1391), with
 * every interface language's own names.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RATINGS } from "@fluency-arcade/core/game/fsrs/cardOf";
import { de } from "@fluency-arcade/core/i18n/de";
import { en } from "@fluency-arcade/core/i18n/en";
import { es } from "@fluency-arcade/core/i18n/es";
import { fr } from "@fluency-arcade/core/i18n/fr";
import { ja } from "@fluency-arcade/core/i18n/ja";
import { ko } from "@fluency-arcade/core/i18n/ko";
import { pl } from "@fluency-arcade/core/i18n/pl";
import { zh } from "@fluency-arcade/core/i18n/zh";

import { ratingsLayout, WIDE_RATINGS } from "./ratingsLayout.ts";

const TEXT = { de, en, es, fr, ja, ko, pl, zh };

/** The ratings' width on a phone this wide: less the screen's margins and the card's shadow. */
const on = (phone: number, lang: keyof typeof TEXT, fontScale = 1) =>
  ratingsLayout(
    RATINGS.map((r) => TEXT[lang].study.ratings[r]),
    phone - 40,
    fontScale,
  );

const today = { fontSize: 14, twoRows: false };
const twoRows = { fontSize: 14, twoRows: true };

describe("ratingsLayout", () => {
  it("keeps today's row where every name fits it", () => {
    for (const phone of [320, 360, 390, 800]) {
      assert.deepEqual(on(phone, "en"), today);
      assert.deepEqual(on(phone, "ko"), today);
      assert.deepEqual(on(phone, "zh"), today);
    }

    for (const lang of Object.keys(TEXT) as (keyof typeof TEXT)[]) {
      assert.deepEqual(on(800, lang), today, lang);
    }

    // NOCHMAL is 68.6 wide in the font, in a 69.5 button.
    assert.deepEqual(on(412, "de"), today);
  });

  it("shrinks all four to the longest name, no smaller than 12", () => {
    // NOCHMAL is 59.8 wide at 12 and 64.2 at 13, in a 64 button.
    assert.deepEqual(on(390, "de"), { fontSize: 12, twoRows: false });
    // JESZCZE, as RAZ can go under it.
    assert.deepEqual(on(390, "pl"), { fontSize: 13, twoRows: false });
    assert.deepEqual(on(360, "es"), { fontSize: 13, twoRows: false });
  });

  it("stands in two rows of two where a name doesn't fit at 12", () => {
    for (const phone of [320, 360]) {
      for (const lang of ["de", "fr", "ja", "pl"] as const) {
        assert.deepEqual(on(phone, lang), twoRows, `${lang} ${phone}`);
      }
    }

    assert.deepEqual(on(320, "es"), twoRows);
    assert.deepEqual(on(390, "fr"), twoRows);
    // むずかしい stays whole, though Japanese may break between any two characters.
    assert.deepEqual(on(390, "ja"), twoRows);
  });

  it("keeps one row at a desktop's sizes, the names as big as fit", () => {
    const onDesktop = (lang: keyof typeof TEXT) =>
      ratingsLayout(
        RATINGS.map((r) => TEXT[lang].study.ratings[r]),
        608,
        1,
        WIDE_RATINGS,
      );

    assert.deepEqual(onDesktop("en"), { fontSize: 18, twoRows: false });

    for (const lang of Object.keys(TEXT) as (keyof typeof TEXT)[]) {
      assert.equal(onDesktop(lang).twoRows, false, lang);
    }
  });

  it("counts the phone's own text size", () => {
    assert.deepEqual(on(320, "en", 1.5), twoRows);
  });
});
