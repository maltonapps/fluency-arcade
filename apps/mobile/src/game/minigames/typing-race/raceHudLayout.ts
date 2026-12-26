/**
 * Which of a phone's two layouts Avalanche run's HUD takes. Plain values
 * and functions with no React; loadable by `node --test`.
 */
import { CLOCK_ROWS } from "@fluency-arcade/core/config/pixelArt";

import { pixelWidth } from "../../../lib/pickFont.ts";

/** The clock icon's pixel. */
export const CLOCK_PX = 2;

/** The HUD's type sizes, letter spacing and gaps on a phone, and the least width of the accuracy in the wide layout. */
export const HUD_TYPE = {
  wide: { value: 22, gap: 8 },
  narrow: { value: 20, gap: 6 },
  unit: 13,
  best: 11,
  spacing: 1,
  accuracy: 56,
} as const;

/** The widest figures a run can show: three digits a minute, and the clock past ten minutes. */
export const WIDEST_WPM = 888;
const WIDEST_CLOCK = "88:88";

/**
 * The HUD's layout in `room`, chosen from the widest figures it can show
 * so it never changes during a run. `narrow`: smaller figures with the best
 * on a line of its own, where it doesn't fit under the accuracy. `stacked`:
 * the unit under its figure, where it doesn't fit beside it either.
 */
export function raceHudLayout({
  room,
  scale,
  unit,
  accuracy,
  best,
}: {
  room: number;
  /** How many times its size the text is drawn. */
  scale: number;
  unit: string;
  /** The accuracy at 100. */
  accuracy: string;
  /** The best at `WIDEST_WPM`; null when there is none to show. */
  best: string | null;
}): { narrow: boolean; stacked: boolean } {
  const { spacing } = HUD_TYPE;
  const wide = (text: string, font: number, track = 0) =>
    pixelWidth(text, font, track) * scale;

  /** The row's width: clock, figure with its unit, and an end part `end` wide, with a gap between each. */
  const row = ({ value, gap }: { value: number; gap: number }, end: number) =>
    CLOCK_ROWS[0].length * CLOCK_PX +
    wide(WIDEST_CLOCK, value) +
    wide(String(WIDEST_WPM), value) +
    wide(unit, HUD_TYPE.unit, spacing) +
    end +
    4 * gap;

  const end = Math.max(
    HUD_TYPE.accuracy,
    wide(accuracy, HUD_TYPE.wide.value),
    best === null ? 0 : wide(best, HUD_TYPE.best, spacing),
  );

  if (row(HUD_TYPE.wide, end) <= room) {
    return { narrow: false, stacked: false };
  }

  const { narrow } = HUD_TYPE;

  return {
    narrow: true,
    stacked: row(narrow, wide(accuracy, narrow.value)) > room,
  };
}
