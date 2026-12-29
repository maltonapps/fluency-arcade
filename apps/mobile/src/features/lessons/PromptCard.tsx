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
import { StyleSheet, useWindowDimensions, View } from "react-native";

import { LangText } from "@/components/LangText";
import { PANEL_PAD, SCREEN_SIDES } from "@/features/script/lessonStyles";
import { Squares } from "@/features/script/Squares";
import { fitStep } from "@/lib/fitStep";
import { pickFont } from "@/lib/pickFont";
import { useScreenSize } from "@/lib/useScreenSize";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors } from "@/theme/theme";

import {
  lessonLayout,
  LOW_WINDOW,
  SHADOW,
  wideColumn,
  wideLayout,
} from "./lessonLayout";

type Drill = Extract<LessonState, { step: "drill" }>;

/** The prompt's type sizes, the web's on a phone: a word's and a meaning's at their largest, on up to `lines` lines of it. */
const PROMPT = {
  toBase: { most: 48, least: 20, height: 2 * 48 * 1.2 },
  toTarget: { most: 30, least: 16, height: 3 * 30 * 1.2 },
} as const;

/** A desktop's, on one line that shrinks by the website's steps, and the height it keeps in every round; then a low window's. */
const WIDE_PROMPT = { toBase: 64, toTarget: 40, box: 136 };
const LOW_PROMPT = { toBase: 40, toTarget: 28, box: 72 };

/** The board's edges and padding at the sides, on a desktop. */
const WIDE_SIDES = 2 * (BORDER + wideLayout.board.paddingHorizontal);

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
  const { height } = useWindowDimensions();
  const wide = useWide();
  const { target, base } = pack.meta;
  const whole =
    round.kind === "toBase"
      ? targetText(target, round.word)
      : langText(base, mainMeaning(round.word));
  const { reading, ...prompt } = whole;

  if (wide) {
    const sizes = height < LOW_WINDOW ? LOW_PROMPT : WIDE_PROMPT;
    const most = sizes[round.kind];
    const room = wideColumn(wide).width - WIDE_SIDES;
    const font = most * fitStep([prompt.text], most, room);

    return (
      <View style={[lessonLayout.board, wideLayout.board]}>
        <Squares
          marks={squareMarks(state)}
          round={round.again ?? state.round}
        />
        <View
          style={[
            styles.promptBox,
            styles.widePromptBox,
            { height: sizes.box },
          ]}
        >
          {/* With its reading, which a browser draws under the word. */}
          <LangText
            t={whole}
            style={[styles.prompt, { fontSize: font, lineHeight: font * 1.15 }]}
          />
        </View>
      </View>
    );
  }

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
  widePromptBox: { flexGrow: 0, minHeight: 0 },
  prompt: { color: colors.ink, textAlign: "center" },
  reading: { fontSize: 20, color: colors.muted, textAlign: "center" },
});
