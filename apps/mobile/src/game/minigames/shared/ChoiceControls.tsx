import { choiceMark } from "@fluency-arcade/core/game/minigames/shared/choiceMark";
import { type ComponentRef, useRef } from "react";
import { StyleSheet, View } from "react-native";

import { useBoardStyles } from "@/features/duel/boardStyles";
import type { ControlsProps } from "@/game/controlsProps";
import { fitStep } from "@/lib/fitStep";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useArrowFocus } from "@/lib/useArrowFocus";
import { useFirstFocus } from "@/lib/useFirstFocus";
import { useWide } from "@/lib/WideScreen";
import { boardRoom } from "@/lib/wideSize";
import { BORDER, fonts } from "@/theme/theme";

import { ChoiceButton } from "./ChoiceButton";

/** A desktop option's largest type, and what it takes beside its words: its padding and edges. */
const WIDE_FONT = 26;
const WIDE_SIDES = 2 * (8 + BORDER);

/** The type size a desktop's options share, side by side in the board's strip with `gap` between them: a long one shrinks them all, by the website's steps. Null on a phone, which shrinks each itself. */
function useRowFont(options: readonly string[], gap: number): number | null {
  const wide = useWide();
  const board = useBoardStyles();

  if (!wide || !board) {
    return null;
  }

  const { paddingHorizontal } = board.strip;
  const row = boardRoom(wide) - 2 * Number(paddingHorizontal);
  const each = (row + gap) / Math.max(1, options.length) - gap;

  return WIDE_FONT * fitStep(options, WIDE_FONT, each - WIDE_SIDES);
}

/**
 * The picking layout the choice minigames share: the round's options side by
 * side (two by two when there are four), or one per row in a `column` (the
 * daily quiz's), picked by a tap. `compact` is a ticket's (Ticket office's
 * EASY, #1248): shorter, in the pixel font, as the web's ticket picks;
 * `oneRow` puts four side by side at the ticket's boxes' size (its blank
 * ready ticket, so stepping the difficulty moves nothing). `fit` is
 * Dance-off's EASY (#1251): options of a set height, their words at a size
 * worked out to fit, wrapping only between words; `across` sets its four
 * side by side (a tablet's). Apart from a ticket's, the options' gap is the
 * answer controls' (#1306). `fit`'s `widths` are the options' own, where a
 * long word needs more of the row; `barred` is an option greyed in its place
 * (Red pen's fix, where one is already ringed as wrong, #1453). On a desktop
 * they are always side by side, each picked by its number key too, the
 * arrows move between them, and each round starts with focus on the first.
 */
export function ChoiceControls({
  round,
  phase,
  outcome,
  onSubmit,
  column = false,
  compact = false,
  oneRow = false,
  fit,
  across = false,
  barred,
}: ControlsProps & {
  column?: boolean;
  compact?: boolean;
  oneRow?: boolean;
  fit?: { height: number; font: number; widths?: readonly number[] };
  across?: boolean;
  barred?: string;
}) {
  const { gap } = useAnswerSizes();
  const ticket = compact || oneRow;
  const live = phase === "playing";
  // Before the first round the choices stay blank so they don't give the sample away.
  const waiting = phase === "idle" || phase === "countdown";
  const { code, dir, wordBreak } = round.answerLang;
  const options = round.options ?? [];
  const row = useRef<ComponentRef<typeof View>>(null);
  const rowFont = useRowFont(options, gap);
  const wide = rowFont !== null;
  const first = useFirstFocus(live && wide);

  useArrowFocus(row);

  return (
    <View
      ref={row}
      style={[
        styles.row,
        !ticket && { gap },
        (oneRow || wide) && styles.noWrap,
      ]}
    >
      {options.map((option, i) => (
        <ChoiceButton
          key={`${round.promptId}-${option}`}
          ref={i === 0 ? first : undefined}
          keyNumber={i + 1}
          t={{
            text: waiting ? " " : option,
            lang: code,
            dir,
            wordBreak,
            reading: waiting ? undefined : round.readings?.[option],
          }}
          mark={choiceMark(option, round, outcome)}
          disabled={!live || option === barred}
          barred={option === barred}
          onPress={() => onSubmit(option)}
          fitted={fit != null}
          style={[
            options.length === 4 && !across && !wide && styles.oneOfFour,
            column && styles.oneRow,
            compact && styles.compact,
            oneRow && styles.fourInRow,
            fit && { minHeight: fit.height },
            fit?.widths && { flexGrow: 0, flexBasis: fit.widths[i] },
          ]}
          textStyle={[
            wide && { fontSize: rowFont },
            compact && styles.compactText,
            fit && { fontSize: fit.font, lineHeight: fit.font * 1.2 },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  // Two to a row: wider than a third of it, so the third option wraps.
  oneOfFour: { flexBasis: "40%" },
  oneRow: { flexBasis: "100%", minHeight: 48 },
  compact: { minHeight: 48 },
  noWrap: { flexWrap: "nowrap" },
  // The ticket's boxes' size (`AnswerBoxes`, 46 by 56): blank, they have no text to set their width.
  fourInRow: {
    flexGrow: 0,
    flexBasis: "auto",
    width: 50,
    height: 56,
    minHeight: 0,
  },
  compactText: { fontFamily: fonts.pixelBold, fontSize: 22 },
});
