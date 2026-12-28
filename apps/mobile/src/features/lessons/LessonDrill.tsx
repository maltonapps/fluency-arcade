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
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { DrillPick, type PickMark } from "@/features/script/DrillPick";
import { SCREEN_SIDES } from "@/features/script/lessonStyles";
import { pickFont } from "@/lib/pickFont";
import { useAnnounce } from "@/lib/useAnnounce";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useScreenSize } from "@/lib/useScreenSize";
import { BORDER, colors } from "@/theme/theme";

import { lessonLayout, SHADOW } from "./lessonLayout";
import { PromptCard } from "./PromptCard";

type Drill = Extract<LessonState, { step: "drill" }>;

/** An answer's padding at the sides. */
const PICK_PAD = 4;

/** An answer's, on up to three lines. */
const PICK = { most: 16, least: 12, height: 3 * 16 * 1.2 } as const;

/**
 * The drill (the web's `LessonDrill`): ten round squares, the prompt big on
 * the white card (a word, then from round 6 a meaning) and its four answers
 * two by two under it, picked by a tap. A right pick turns teal; a wrong one
 * red with the right one teal. The next round follows after its beat.
 */
export function LessonDrill({
  state,
  pack,
  onPick,
}: {
  state: Drill;
  pack: PackShell;
  onPick: (wordId: string) => void;
}) {
  const t = useTranslations();
  const { width, fontScale } = useScreenSize();
  const { height, gap } = useAnswerSizes();
  const { target, base } = pack.meta;
  const round = state.rounds.at(state.round);
  const pick = state.picks.at(state.round)?.wordId;

  if (!round) {
    return null;
  }

  const column = width - SCREEN_SIDES - SHADOW;
  const fontSize = pickFont(
    round.options.map((o) => optionText(round, o)),
    {
      ...PICK,
      width: (column - gap) / 2 - 2 * (BORDER + PICK_PAD),
      fontScale,
    },
  );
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
    <ScrollView
      style={lessonLayout.scroll}
      contentContainerStyle={lessonLayout.body}
    >
      <PromptCard state={state} round={round} pack={pack} />
      <Verdict state={state} round={round} />
      <View
        accessibilityLabel={t(
          round.kind === "toBase" ? "script.meanings" : "lessons.words",
        )}
        style={[styles.picks, { gap }]}
      >
        {round.options.map((option) => (
          <DrillPick
            key={`${String(state.round)}:${option.id}`}
            mark={markOf(option)}
            onPress={() => onPick(option.id)}
            style={[styles.pick, { minHeight: height }]}
          >
            <LangText
              t={
                round.kind === "toBase"
                  ? langText(base, mainMeaning(option))
                  : targetText(target, option)
              }
              style={[
                styles.pickText,
                { fontSize },
                markOf(option) === "wrong" && styles.wrongText,
              ]}
            />
          </DrillPick>
        ))}
      </View>
    </ScrollView>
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
  // Two by two, each as wide as the other whatever its text.
  pick: { flexShrink: 1, paddingHorizontal: PICK_PAD, paddingVertical: 2 },
  pickText: { color: colors.ink, textAlign: "center" },
  wrongText: { color: colors.wrongInk },
});
