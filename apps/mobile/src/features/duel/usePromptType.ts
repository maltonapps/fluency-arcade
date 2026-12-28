import type { Round } from "@fluency-arcade/core/game/types";
import type { TextProps, TextStyle } from "react-native";

import { fitStep } from "@/lib/fitStep";
import { useWide } from "@/lib/WideScreen";
import { boardRoom, fluid } from "@/lib/wideSize";

import { useBoardStyles } from "./boardStyles";
import { useFittedSize } from "./PromptFx";

/** A prompt's and a gap sentence's size on a phone, before it shrinks to fit. */
export const PROMPT_SIZE = 40;
export const SENTENCE_SIZE = 30;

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
 * and steps. `em` is the size it ends up at, for its sparks.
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
  const { fitted, onTextLayout } = useFittedSize(
    round.gap ? SENTENCE_SIZE : PROMPT_SIZE,
  );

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
  const room = boardRoom(wide) - 2 * board.areaPad;
  const em = most * fitStep([lineOf(round, filled)], most, room);

  return {
    em,
    text: {},
    style: { fontSize: em, lineHeight: em * (round.gap ? 1.25 : 1.15) },
    blank: blankStyle(em),
  };
}
