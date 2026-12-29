/**
 * Unit tests for the topics screen's tiles on a desktop (#1540), with every
 * interface language's own topic names.
 *
 *   pnpm test
 */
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

import { longestWord } from "../../lib/pickFont.ts";
import { wideSize } from "../../lib/wideSize.ts";
import { wideTiles } from "./wideTiles.ts";

const TEXT = { de, en, es, fr, ja, ko, pl, zh };
const namesIn = (lang: keyof typeof TEXT) =>
  Object.values(TEXT[lang].topics.names);

function tilesAt(
  width: number,
  height: number,
  lang: keyof typeof TEXT = "en",
) {
  const wide = wideSize(width, height, "menu");

  assert.ok(wide);

  return { wide, ...wideTiles(wide, 1, namesIn(lang)) };
}

describe("wideTiles", () => {
  it("lays five across on a desktop and two on an upright tablet, inside the page", () => {
    for (const [width, height, across] of [
      [1024, 768, 5],
      [1280, 800, 5],
      [1440, 900, 5],
      [1920, 1080, 5],
      [844, 390, 5],
      [768, 1024, 2],
      [1199, 1600, 2],
      [1200, 1600, 5],
    ] as const) {
      const { wide, tile, gap } = tilesAt(width, height);
      const row = (n: number) => n * tile + (n - 1) * gap;

      assert.ok(row(across) <= wide.inside, `${across} fit ${width}`);
      assert.ok(row(across + 1) > wide.inside, `no more fit ${width}`);
    }
  });

  it("names the topics at the website's size where every word fits", () => {
    assert.equal(tilesAt(1440, 900).name, 16);
    assert.equal(tilesAt(1920, 1080).name, 16);
  });

  it("never breaks a topic's word on a desktop, in any interface language", () => {
    for (const lang of Object.keys(TEXT) as (keyof typeof TEXT)[]) {
      for (const width of [1024, 1280, 1440, 1920]) {
        const { tile, name } = tilesAt(width, 800, lang);

        assert.ok(
          longestWord(namesIn(lang), name, 2) <= tile - 40,
          `${lang} ${width}`,
        );
      }
    }
  });
});
