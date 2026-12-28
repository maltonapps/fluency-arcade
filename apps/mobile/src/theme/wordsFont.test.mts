/**
 * Unit tests for the app's words font, `assets/fonts/FluencyWords-Regular.ttf`
 * (Jua joined with the website's fill font, #1330): it has every letter and
 * mark the Latin-script packs and interface languages use, so none is drawn
 * in the phone's own thin font, and Jua's line metrics, so no line moves.
 * After changing either font, run `scripts/joinWordsFont.py` again.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { font, fontGlyphs, tableAt } from "./readWordsFont.mts";

const CORE = join(import.meta.dirname, "../../../../packages/core/src");

/** The languages written in Latin script: their packs and interface text must draw whole in the words font. */
const LATIN = ["en", "es", "fr", "pl", "de"];

/** The text of every pack between two Latin-script languages, and of those languages' interface text. */
function latinTexts(): { from: string; text: string }[] {
  const packs = readdirSync(join(CORE, "packs"), { withFileTypes: true })
    .filter(
      (d) =>
        d.isDirectory() && d.name.split("-").every((l) => LATIN.includes(l)),
    )
    .flatMap((d) =>
      readdirSync(join(CORE, "packs", d.name))
        .filter((f) => f.endsWith(".json"))
        .map((f) => join("packs", d.name, f)),
    );

  return [...packs, ...LATIN.map((l) => join("i18n", `${l}.ts`))].map(
    (from) => ({ from, text: readFileSync(join(CORE, from), "utf8") }),
  );
}

/**
 * Characters the Latin-script text holds that no words font draws: marks
 * that sit in pixel-font labels or stand for a picture (arrows, the play
 * mark), which the phone's own font draws as before.
 */
const NOT_LETTERS =
  /[\p{Extended_Pictographic}\p{So}\p{Sm}\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

describe("the words font", () => {
  const chars = fontGlyphs();

  it("has Jua's letters and the fill font's", () => {
    for (const ch of "aZ9한글áéíóúüñ¿¡çœàèùâêîôûëïÿąćęłńóśźżäöüß„“”’–—…«»") {
      assert.ok(chars.has(ch.codePointAt(0) ?? 0), `no ${ch}`);
    }
  });

  it("has every letter and mark of the Latin-script packs and interface text", () => {
    for (const { from, text } of latinTexts()) {
      const missing = new Set<string>();

      // By code point: the font maps code points, and these texts hold no joined marks to keep whole.
      for (const ch of text) {
        if (
          ch > "~" &&
          !NOT_LETTERS.test(ch) &&
          !chars.has(ch.codePointAt(0) ?? 0)
        ) {
          missing.add(ch);
        }
      }

      assert.deepEqual([...missing], [], from);
    }
  });

  it("keeps Jua's line metrics, so no line changes height", () => {
    const hhea = tableAt("hhea");
    const head = tableAt("head");

    assert.deepEqual(
      [
        font.readUInt16BE(head + 18),
        font.readInt16BE(hhea + 4),
        font.readInt16BE(hhea + 6),
        font.readInt16BE(hhea + 8),
        font.readInt16BE(head + 38),
        font.readInt16BE(head + 42),
      ],
      // Units per em; ascent, descent and line gap; the lowest and highest point of its box.
      [1000, 800, -200, 250, -242, 867],
    );
  });
});
