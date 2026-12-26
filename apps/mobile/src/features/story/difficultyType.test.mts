/**
 * Unit tests for the type a scene's three difficulties share (#1391), with
 * every interface language's own names.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { STORY_DIFFICULTIES } from "@fluency-arcade/core/config/game";
import { de } from "@fluency-arcade/core/i18n/de";
import { en } from "@fluency-arcade/core/i18n/en";
import { es } from "@fluency-arcade/core/i18n/es";
import { fr } from "@fluency-arcade/core/i18n/fr";
import { ja } from "@fluency-arcade/core/i18n/ja";
import { ko } from "@fluency-arcade/core/i18n/ko";
import { pl } from "@fluency-arcade/core/i18n/pl";
import { zh } from "@fluency-arcade/core/i18n/zh";

import { difficultyType } from "./difficultyType.ts";

const TEXT = { de, en, es, fr, ja, ko, pl, zh };

/** The switch's inside on a phone this wide: less the screen's, the board's and the panel's edges and its own. */
const on = (phone: number, lang: keyof typeof TEXT) =>
  difficultyType(
    STORY_DIFFICULTIES.map((d) => TEXT[lang].story.difficulties[d]),
    phone - 120,
    1,
  );

const today = { fontSize: 16, letterSpacing: 2 };

describe("difficultyType", () => {
  it("keeps today's type where every name fits it", () => {
    for (const lang of Object.keys(TEXT) as (keyof typeof TEXT)[]) {
      assert.deepEqual(on(800, lang), today, lang);
    }

    for (const lang of ["de", "en", "es", "ko", "pl", "zh"] as const) {
      assert.deepEqual(on(360, lang), today, lang);
    }

    // DIFFICILE is 96.3 wide today, in a 97 option.
    assert.deepEqual(on(411, "fr"), today);
    assert.deepEqual(on(320, "ko"), today);
    assert.deepEqual(on(320, "zh"), today);
  });

  it("shrinks all three to the longest name, its letters closer, no smaller than 12", () => {
    // SCHWER is 72.7 wide today, in a 66.7 option.
    assert.deepEqual(on(320, "de"), { fontSize: 15, letterSpacing: 0 });
    // DIFFICILE is 63.7 at 13 with its letters close, and 67.8 even at 12 with them 1 apart.
    assert.deepEqual(on(320, "fr"), { fontSize: 13, letterSpacing: 0 });
    assert.deepEqual(on(360, "fr"), { fontSize: 15, letterSpacing: 0 });
    assert.deepEqual(on(320, "ja"), { fontSize: 13, letterSpacing: 0 });
  });
});
