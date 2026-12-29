import {
  type LessonRound,
  type LessonState,
  optionText,
  pickResult,
} from "@fluency-arcade/core/features/lessons/lessonDrill";
import {
  langText,
  mainMeaning,
  targetText,
} from "@fluency-arcade/core/game/types";
import type { PackShell, WordItem } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { DrillPick, type PickMark } from "@/features/script/DrillPick";
import { SCREEN_SIDES } from "@/features/script/lessonStyles";
import { usePickFocus } from "@/features/script/usePickFocus";
import { groupProps } from "@/lib/ariaProps";
import { pickFont } from "@/lib/pickFont";
import { useAnnounce } from "@/lib/useAnnounce";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useGroupEnter } from "@/lib/useGroupEnter";
import { useScreenSize } from "@/lib/useScreenSize";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors } from "@/theme/theme";

import { LOW_WINDOW, SHADOW, wideColumn } from "./lessonLayout";
import { LessonStep } from "./LessonStep";
import { PromptCard } from "./PromptCard";

type Drill = Extract<LessonState, { step: "drill" }>;

/** An answer's padding at the sides. */
const PICK_PAD = 4;

/** An answer's, on up to three lines. */
const PICK = { most: 16, least: 12, height: 3 * 16 * 1.2 } as const;

/** The same on a desktop: its height, padding and type, and the gap between two. */
const WIDE = { height: 72, pad: 8, gap: 12 };
const WIDE_PICK = { most: 20, least: 12, height: 3 * 20 * 1.2 } as const;

/** The type size a round's answers share, and how they stand: two by two, or side by side in a window too low for two rows. */
function usePickSizes(texts: readonly string[]) {
  const { width, fontScale } = useScreenSize();
  const low = useWindowDimensions().height < LOW_WINDOW;
  const phone = useAnswerSizes();
  const wide = useWide();
  const across = wide && low ? texts.length : 2;
  const gap = wide ? WIDE.gap : phone.gap;
  const column = wide ? wideColumn(wide).width : width - SCREEN_SIDES - SHADOW;
  const each = (column - (across - 1) * gap) / across;
  const pad = wide ? WIDE.pad : PICK_PAD;

  return {
    fontSize: pickFont(texts, {
      ...(wide ? WIDE_PICK : PICK),
      width: each - 2 * (BORDER + pad),
      fontScale,
    }),
    row: [{ gap }, wide && styles.widePicks],
    pick: [
      { minHeight: wide ? WIDE.height : phone.height },
      wide && styles.widePick,
      wide && low && styles.sideBySide,
    ],
  };
}

/**
 * The drill (the web's `LessonDrill`): ten round squares, the prompt big on
 * the white card (a word, then from round 6 a meaning) and its four answers
 * two by two under it, picked by a tap. A right pick turns teal; a wrong one
 * red with the right one teal. The next round follows after its beat, or on
 * a desktop at once on Enter, where number keys pick too.
 */
export function LessonDrill({
  state,
  pack,
  onPick,
  onGoOn,
}: {
  state: Drill;
  pack: PackShell;
  onPick: (wordId: string) => void;
  /** To the next round, once this one is judged. */
  onGoOn: () => void;
}) {
  const t = useTranslations();
  const { target, base } = pack.meta;
  const round = state.rounds.at(state.round);
  const pick = state.picks.at(state.round)?.wordId;
  const sizes = usePickSizes(
    round?.options.map((o) => optionText(round, o)) ?? [],
  );
  const { row, first, tabIndex } = usePickFocus(pick == null);

  useGroupEnter(row, onGoOn, pick != null);

  if (!round) {
    return null;
  }

  const markOf = (option: WordItem): PickMark | null => {
    if (pick == null) {
      return null;
    }

    if (option === round.word) {
      return "right";
    }

    return option.id === pick ? "wrong" : "dim";
  };

  return (
    <LessonStep>
      <PromptCard state={state} round={round} pack={pack} />
      <Verdict state={state} round={round} />
      <View
        ref={row}
        tabIndex={tabIndex}
        {...groupProps(
          t(round.kind === "toBase" ? "script.meanings" : "lessons.words"),
        )}
        style={[styles.picks, sizes.row]}
      >
        {round.options.map((option, i) => (
          <DrillPick
            key={`${String(state.round)}:${option.id}`}
            ref={i === 0 ? first : undefined}
            keyNumber={i + 1}
            mark={markOf(option)}
            onPress={() => onPick(option.id)}
            style={[styles.pick, sizes.pick]}
          >
            <LangText
              t={
                round.kind === "toBase"
                  ? langText(base, mainMeaning(option))
                  : targetText(target, option)
              }
              style={[
                styles.pickText,
                { fontSize: sizes.fontSize },
                markOf(option) === "wrong" && styles.wrongText,
              ]}
            />
          </DrillPick>
        ))}
      </View>
    </LessonStep>
  );
}

/** Whether the pick was right, for a screen reader: the colours say it on screen. */
function Verdict({ state, round }: { state: Drill; round: LessonRound }) {
  const t = useTranslations();
  const result = pickResult(state);
  const said =
    result == null
      ? undefined
      : t(result === "right" ? "lessons.markRight" : "lessons.markMissed", {
          word: round.word.target,
        });

  useAnnounce(said);

  return (
    <Text accessibilityLiveRegion="polite" style={styles.verdict}>
      {said}
    </Text>
  );
}

const styles = StyleSheet.create({
  // Read out, not shown. Not `opacity: 0`, which Android keeps from TalkBack.
  verdict: {
    position: "absolute",
    width: 1,
    height: 1,
    overflow: "hidden",
    color: "transparent",
  },
  picks: { flexDirection: "row", flexWrap: "wrap", marginRight: SHADOW },
  widePicks: { marginRight: 0 },
  // Two by two, each as wide as the other whatever its text.
  pick: { flexShrink: 1, paddingHorizontal: PICK_PAD, paddingVertical: 2 },
  widePick: { paddingHorizontal: WIDE.pad, paddingVertical: 6 },
  sideBySide: { flexBasis: 0 },
  pickText: { color: colors.ink, textAlign: "center" },
  wrongText: { color: colors.wrongInk },
});
