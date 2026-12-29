import { choiceMark } from "@fluency-arcade/core/game/minigames/shared/choiceMark";
import { type ComponentRef, useRef } from "react";
import { StyleSheet, View } from "react-native";

import type { ControlsProps } from "@/game/controlsProps";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useArrowFocus } from "@/lib/useArrowFocus";
import { useFirstFocus } from "@/lib/useFirstFocus";
import { useNarrow } from "@/lib/useNarrow";
import { useWide } from "@/lib/WideScreen";
import { fonts } from "@/theme/theme";

import { ChoiceButton } from "./ChoiceButton";
import { useChoiceFonts } from "./useChoiceFonts";

/** The room between a desktop's two rows of two (`dailyQuiz.module.css`). */
const PAIRS_GAP = 16;

type ChoiceControlsProps = ControlsProps & {
  column?: boolean;
  compact?: boolean;
  oneRow?: boolean;
  fit?: { height: number; font: number; widths?: readonly number[] };
  across?: boolean;
  barred?: string;
};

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
 * they are side by side, the daily quiz's two by two, each picked by its
 * number key too, the arrows move between them, and each round starts with
 * focus on the first.
 * At a phone's width in a browser three are one above the other, as on the
 * website: side by side they are too narrow for a long word.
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
}: ChoiceControlsProps) {
  const { gap, tap } = useAnswerSizes();
  const ticket = compact || oneRow;
  const live = phase === "playing";
  // Before the first round the choices stay blank so they don't give the sample away.
  const waiting = phase === "idle" || phase === "countdown";
  const { code, dir, wordBreak } = round.answerLang;
  const options = round.options ?? [];
  const row = useRef<ComponentRef<typeof View>>(null);
  const wide = useWide() !== null;
  const stacked =
    useNarrow() !== null && options.length === 3 && !ticket && !fit;
  const pairs = wide && column;
  const twoByTwo = pairs || (options.length === 4 && !across && !wide);
  const type = useChoiceFonts(
    options,
    round.readings,
    pairs ? 2 : column || stacked ? 1 : twoByTwo ? 2 : options.length,
    pairs ? PAIRS_GAP - gap : 0,
  );
  const first = useFirstFocus(live && wide);
  const firstPick = options.find((option) => option !== barred);

  useArrowFocus(row);

  return (
    <View
      ref={row}
      style={[
        styles.row,
        !ticket && { gap },
        (oneRow || (wide && !pairs)) && styles.noWrap,
        pairs && { gap: PAIRS_GAP },
      ]}
    >
      {options.map((option, i) => (
        <ChoiceButton
          key={`${round.promptId}-${option}`}
          ref={option === firstPick ? first : undefined}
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
            twoByTwo && styles.oneOfFour,
            column && !pairs && styles.oneRow,
            stacked && [styles.oneRow, { minHeight: tap }],
            compact && styles.compact,
            oneRow && styles.fourInRow,
            fit && { minHeight: fit.height },
            fit?.widths && { flexGrow: 0, flexBasis: fit.widths[i] },
          ]}
          readingStyle={type && { fontSize: type.reading }}
          textStyle={[
            type && { fontSize: type.option },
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
