import {
  type LessonRound,
  type LessonState,
  squareMarks,
} from "@fluency-arcade/core/features/lessons/lessonDrill";
import {
  langText,
  mainMeaning,
  targetText,
} from "@fluency-arcade/core/game/types";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { StyleSheet, View } from "react-native";

import { LangText } from "@/components/LangText";
import { PANEL_PAD, SCREEN_SIDES } from "@/features/script/lessonStyles";
import { Squares } from "@/features/script/Squares";
import { pickFont } from "@/lib/pickFont";
import { useScreenSize } from "@/lib/useScreenSize";
import { BORDER, colors } from "@/theme/theme";

import { lessonLayout, SHADOW } from "./lessonLayout";

type Drill = Extract<LessonState, { step: "drill" }>;

/** The prompt's type sizes, the web's on a phone: a word's and a meaning's at their largest, on up to `lines` lines of it. */
const PROMPT = {
  toBase: { most: 48, least: 20, height: 2 * 48 * 1.2 },
  toTarget: { most: 30, least: 16, height: 3 * 30 * 1.2 },
} as const;

/** The white card: the ten round squares over the round's prompt, a word (its reading under it) or, from round 6, a meaning, big. */
export function PromptCard({
  state,
  round,
  pack,
}: {
  state: Drill;
  round: LessonRound;
  pack: PackShell;
}) {
  const { width, fontScale } = useScreenSize();
  const { target, base } = pack.meta;
  const { reading, ...prompt } =
    round.kind === "toBase"
      ? targetText(target, round.word)
      : langText(base, mainMeaning(round.word));
  const fontSize = pickFont([prompt.text], {
    ...PROMPT[round.kind],
    width: width - SCREEN_SIDES - SHADOW - 2 * (BORDER + PANEL_PAD),
    fontScale,
  });

  return (
    <View style={lessonLayout.board}>
      {/* A round that came back is asked on its first asking's square. */}
      <Squares marks={squareMarks(state)} round={round.again ?? state.round} />
      <View style={styles.promptBox}>
        <LangText t={prompt} style={[styles.prompt, { fontSize }]} />
        {reading != null && (
          <LangText t={{ ...prompt, text: reading }} style={styles.reading} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Takes the card's room, so a longer prompt moves neither the squares nor the answers.
  promptBox: {
    flexGrow: 1,
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    minHeight: 104,
  },
  prompt: { color: colors.ink, textAlign: "center" },
  reading: { fontSize: 20, color: colors.muted, textAlign: "center" },
});
