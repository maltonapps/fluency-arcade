import type { Round } from "@fluency-arcade/core/game/types";
import type { TextProps, TextStyle } from "react-native";

import { letterEms } from "@/lib/ems";
import { fitStep } from "@/lib/fitStep";
import { widestPart } from "@/lib/pickFont";
import { useNarrow } from "@/lib/useNarrow";
import { useWide } from "@/lib/WideScreen";
import { boardRoom, fluid } from "@/lib/wideSize";

import { useBoardStyles } from "./boardStyles";
import { useFittedSize } from "./PromptFx";

/** A prompt's and a gap sentence's size on a phone, before it shrinks to fit. */
export const PROMPT_SIZE = 40;
export const SENTENCE_SIZE = 30;

/** A phone's room taken beside the prompt: the board's sides, and the daily quiz's speaker. */
const SIDES = 2 * 16;
const SPEAKER = 64;

/** The daily quiz's speaker on a desktop, one size at every step, and its gap from the prompt. */
export const SAY_SIDE = 44;
export const SAY_GAP = 16;

/** An empty gap's width on a desktop, its margins included, in letters. */
const BLANK = "0".repeat(3);

/** What the prompt's one line reads, for its width: a gap is empty until it is answered right. */
const lineOf = ({ gap, prompt, reveal }: Round, filled: boolean) =>
  gap
    ? `${gap.before}${filled ? reveal.text : BLANK}${gap.after}`
    : prompt.text;

/** A desktop's gap: a box on a thick line, as the website's `.blank`. */
const blankStyle = (font: number) =>
  ({
    display: "inline-block",
    minWidth: 1.4 * font,
    marginHorizontal: 0.06 * font,
    lineHeight: font,
    textAlign: "center",
    textDecorationLine: "none",
    borderBottomWidth: 0.1 * font,
    borderColor: "currentcolor",
  }) as unknown as TextStyle;

/**
 * The prompt's type. A phone shrinks it itself (`adjustsFontSizeToFit`),
 * which a browser can't: a desktop's is worked out, by the website's sizes
 * and steps, and at a phone's width in a browser it wraps, smaller only
 * where a word is wider than the board. `em` is the size it ends up at, for its sparks.
 */
export function usePromptType(
  round: Round,
  filled: boolean,
): {
  em: number;
  text: TextProps;
  style: TextStyle | null;
  blank: TextStyle | null;
} {
  const wide = useWide();
  const board = useBoardStyles();
  const narrow = useNarrow();
  const size = round.gap ? SENTENCE_SIZE : PROMPT_SIZE;
  const { fitted, onTextLayout } = useFittedSize(size);

  if (narrow !== null) {
    const room = narrow - SIDES - (round.itemKind ? SPEAKER : 0);
    const em = Math.min(
      size,
      room / widestPart(lineOf(round, filled), letterEms),
    );

    return {
      em,
      text: {},
      style: { fontSize: em, lineHeight: em * 1.2 },
      blank: null,
    };
  }

  if (!wide || !board) {
    return {
      em: fitted,
      text: {
        onTextLayout,
        numberOfLines: round.gap || round.prompt.reading != null ? 3 : 2,
        adjustsFontSizeToFit: true,
        minimumFontScale: round.gap ? 0.5 : 0.4,
      },
      style: null,
      blank: null,
    };
  }

  const most = fluid(round.gap ? board.sentence : board.prompt, wide);
  const room =
    boardRoom(wide) -
    2 * board.areaPad -
    (round.itemKind ? (SAY_SIDE + SAY_GAP) / wide.s : 0);
  const em = most * fitStep([lineOf(round, filled)], most, room);

  return {
    em,
    text: {},
    style: { fontSize: em, lineHeight: em * (round.gap ? 1.25 : 1.15) },
    blank: blankStyle(em),
  };
}
