/**
 * The app's words font, `assets/fonts/FluencyWords-Regular.ttf`, read for the
 * unit tests: which characters it draws and how wide each is.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { graphemes } from "@fluency-arcade/core/lib/graphemes";

export const font = readFileSync(
  join(import.meta.dirname, "../../assets/fonts/FluencyWords-Regular.ttf"),
);

/** Where a table of the font file starts. */
export function tableAt(tag: string): number {
  const tables = font.readUInt16BE(4);

  for (let i = 0; i < tables; i++) {
    const record = 12 + 16 * i;

    if (font.toString("ascii", record, record + 4) === tag) {
      return font.readUInt32BE(record + 8);
    }
  }

  return assert.fail(`the font has no ${tag} table`);
}

/** The glyph of every character in the font's Unicode `cmap` (format 4, the Basic Multilingual Plane). */
export function fontGlyphs(): Map<number, number> {
  const cmap = tableAt("cmap");
  const chars = new Map<number, number>();

  for (let i = 0; i < font.readUInt16BE(cmap + 2); i++) {
    const sub = cmap + font.readUInt32BE(cmap + 8 + 8 * i);

    if (font.readUInt16BE(sub) !== 4) {
      continue;
    }

    const segments = font.readUInt16BE(sub + 6) / 2;
    const ends = sub + 14;
    const starts = ends + 2 * segments + 2;
    const deltas = starts + 2 * segments;
    const offsets = deltas + 2 * segments;

    for (let s = 0; s < segments; s++) {
      const end = font.readUInt16BE(ends + 2 * s);
      const offset = font.readUInt16BE(offsets + 2 * s);

      for (let c = font.readUInt16BE(starts + 2 * s); c <= end; c++) {
        const glyph =
          offset === 0
            ? (c + font.readUInt16BE(deltas + 2 * s)) & 0xffff
            : font.readUInt16BE(
                offsets +
                  2 * s +
                  offset +
                  2 * (c - font.readUInt16BE(starts + 2 * s)),
              );

        if (glyph !== 0 && c !== 0xffff) {
          chars.set(c, glyph);
        }
      }
    }
  }

  return chars;
}

const glyphs = fontGlyphs();

/** A text's width in ems as the font draws it, from its glyphs' advances (`hmtx`). */
export function drawnEms(text: string): number {
  const metrics = font.readUInt16BE(tableAt("hhea") + 34);
  const hmtx = tableAt("hmtx");

  return graphemes(text.normalize("NFC")).reduce((w, letter) => {
    const glyph = glyphs.get(letter.codePointAt(0) ?? 0);

    assert.ok(glyph !== undefined, `the font has no ${letter}`);

    return (
      w + font.readUInt16BE(hmtx + 4 * Math.min(glyph, metrics - 1)) / 1000
    );
  }, 0);
}
