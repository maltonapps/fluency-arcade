import type { Round } from "@fluency-arcade/core/game/types";

import { useBoardStyles } from "@/features/duel/boardStyles";
import { fitWords } from "@/lib/fitStep";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useNarrow } from "@/lib/useNarrow";
import { useWide } from "@/lib/WideScreen";
import { boardRoom } from "@/lib/wideSize";
import { BORDER } from "@/theme/theme";

/** An option's largest type, and its padding: a desktop's and, in a browser, a phone's. */
const WIDE = { font: 26, pad: 8 };
const NARROW = { font: 24, pad: 6 };

/** The strip's padding each side on a phone. */
const STRIP_PAD = 16;

/** A reading's largest type, under its word (`LangText`). */
const READING = 16;

/**
 * The type sizes a browser's options share, `columns` to a row of the strip:
 * a long one shrinks them all, by the website's steps, and wraps between its
 * words after that. A reading of its own line has its own size; a desktop's
 * is the browser's ruby. `beside` is the width something else takes of a
 * desktop's row (Wordbies' LOCKED). Null on a phone, which shrinks each itself.
 */
export function useChoiceFonts(
  options: readonly string[],
  readings: Round["readings"],
  columns: number,
  beside = 0,
): { option: number; reading: number } | null {
  const wide = useWide();
  const board = useBoardStyles();
  const narrow = useNarrow();
  const { gap } = useAnswerSizes();
  /** What an option's words have of a strip `row` wide. */
  const roomIn = (row: number, pad: number) =>
    (row + gap) / columns - gap - 2 * (pad + BORDER);

  if (wide && board) {
    const row =
      boardRoom(wide) - 2 * Number(board.strip.paddingHorizontal) - beside;

    return {
      option: fitWords(options, WIDE.font, roomIn(row, WIDE.pad)),
      reading: READING,
    };
  }

  if (narrow === null) {
    return null;
  }

  const room = roomIn(narrow - 2 * STRIP_PAD, NARROW.pad);

  return {
    option: fitWords(options, NARROW.font, room),
    reading: fitWords(
      Object.values(readings ?? {}).filter((reading) => reading !== undefined),
      READING,
      room,
    ),
  };
}
