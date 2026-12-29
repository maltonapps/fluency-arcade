import type { Round } from "@fluency-arcade/core/game/types";

import { FIT_STEPS, LEAST_FONT, textEms } from "../../../lib/fitStep.ts";
import { boardRoom, type Wide } from "../../../lib/wideSize.ts";
import { BORDER } from "../../../theme/theme.ts";

/** Sentence building's sizes on a desktop. */
interface SentenceSizes {
  play: { gap: number; paddingVertical: number; paddingHorizontal: number };
  prompt: number;
  /** The box of the sentence being built, its words' largest type and the gaps between them. */
  builtHeight: number;
  word: number;
  wordGap: number;
  rowGap: number;
  /** The strip's padding, and the room inside it for the tiles. */
  strip: {
    paddingTop: number;
    paddingBottom: number;
    paddingHorizontal: number;
  };
  bankHeight: number;
  tile: number;
  tileGap: number;
  chip: { paddingVertical: number; paddingHorizontal: number };
  /** The room held for CHECK, in the bottom corner: its longest word's width. */
  checkWidth: number;
  checkHeight: number;
}

/** The website's sizes at `--s: 1` (`sentence.module.css`): two lines of the sentence and two rows of tiles. */
const WIDE: SentenceSizes = {
  play: { gap: 16, paddingVertical: 14, paddingHorizontal: 32 },
  prompt: 22,
  builtHeight: 124,
  word: 43,
  wordGap: 14,
  rowGap: 8,
  strip: { paddingTop: 14, paddingBottom: 16, paddingHorizontal: 20 },
  bankHeight: 116,
  tile: 24,
  tileGap: 10,
  chip: { paddingVertical: 8, paddingHorizontal: 12 },
  checkWidth: 188,
  checkHeight: 52,
};

const UPRIGHT: SentenceSizes = { ...WIDE, builtHeight: 116, word: 40 };

/** In a low window (`Wide.low`). */
const LOW: SentenceSizes = {
  play: { gap: 4, paddingVertical: 6, paddingHorizontal: 12 },
  prompt: 14,
  builtHeight: 66,
  word: 22,
  wordGap: 8,
  rowGap: 2,
  strip: { paddingTop: 8, paddingBottom: 8, paddingHorizontal: 12 },
  bankHeight: 88,
  tile: 18,
  tileGap: 6,
  chip: { paddingVertical: 3, paddingHorizontal: 8 },
  checkWidth: 188,
  checkHeight: 48,
};

export const sentenceSizes = ({ low, upright }: Wide): SentenceSizes =>
  low ? LOW : upright ? UPRIGHT : WIDE;

/** A line's height over its type size, in a tile and in the sentence. */
export const TILE_LINE = 1.2;
export const WORD_LINE = 1.25;

/** A placed word's padding each side, and the cursor's width in ems. */
export const WORD_PAD = 2;
export const CURSOR = 0.35;

/** The gap between a sentence's tiles, written without spaces. */
export const JOINED_GAP = 2;

/** The rows boxes of these `widths` wrap to, `gap` apart, in a room this wide. */
export function flowRows(
  widths: readonly number[],
  gap: number,
  room: number,
): number {
  let rows = 0;
  let used = Infinity;

  for (const width of widths) {
    if (used + gap + width > room) {
      rows += 1;
      used = width;
    } else {
      used += gap + width;
    }
  }

  return rows;
}

/** The largest type, by the website's steps from `most`, at which a box's content is no taller than `height`; the smallest where none is. */
function stepDown(
  most: number,
  height: number,
  heightAt: (font: number) => number,
): number {
  const fonts = FIT_STEPS.map((step) => Math.max(LEAST_FONT, most * step));

  return fonts.find((font) => heightAt(font) <= height) ?? Math.min(...fonts);
}

/** The type a desktop's tiles share, CHECK's room at the end of their last row, and the height they take. */
export function bankFont(
  words: readonly string[],
  wide: Wide,
): { font: number; height: number } {
  const { strip, bankHeight, tile, tileGap, chip, checkWidth, checkHeight } =
    sentenceSizes(wide);
  const room = boardRoom(wide) - 2 * strip.paddingHorizontal;

  const heightAt = (font: number) => {
    const row = font * TILE_LINE + 2 * (chip.paddingVertical + BORDER);
    const tiles = words.map(
      (word) => textEms(word) * font + 2 * (chip.paddingHorizontal + BORDER),
    );
    const rows = flowRows([...tiles, checkWidth], tileGap, room);

    return (rows - 1) * (row + tileGap) + Math.max(row, checkHeight);
  };
  const font = stepDown(tile, bankHeight, heightAt);

  return { font, height: heightAt(font) };
}

/** The type of a desktop's sentence with these `words` placed, its punctuation and cursor beside them. */
export function builtFont(
  words: readonly string[],
  { edges, joined }: Pick<Round, "edges" | "joined">,
  wide: Wide,
): number {
  const { play, builtHeight, word, wordGap, rowGap } = sentenceSizes(wide);
  const gap = joined ? JOINED_GAP : wordGap;
  const room = boardRoom(wide) - 2 * play.paddingHorizontal;

  return stepDown(word, builtHeight, (font) => {
    const tail = Math.max(CURSOR, textEms(edges?.end ?? "")) * font + gap;
    const boxes = words.map(
      (text, i) =>
        textEms(text) * font +
        2 * WORD_PAD +
        (i === words.length - 1 ? tail : 0),
    );
    const start = edges?.start ? [textEms(edges.start) * font] : [];
    const rows = flowRows([...start, ...boxes], gap, room);

    return rows * (font * WORD_LINE + BORDER) + (rows - 1) * rowGap;
  });
}
