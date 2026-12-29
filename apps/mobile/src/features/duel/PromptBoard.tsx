import { FUSE_SEGMENTS } from "@fluency-arcade/core/config/game";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { LangText as LangTextValue } from "@fluency-arcade/core/game/types";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { langProps } from "@/lib/langProps";
import { useWide } from "@/lib/WideScreen";
import { fluid } from "@/lib/wideSize";
import { wordBreak } from "@/lib/wordBreak";
import { colors, fonts } from "@/theme/theme";

import { EDGE_FUSE, useBoardStyles } from "./boardStyles";
import { Countdown } from "./Countdown";
import { FeedbackBand } from "./FeedbackBand";
import { FuseBar } from "./FuseBar";
import { PromptFx } from "./PromptFx";
import { StartButton } from "./StartButton";
import {
  PROMPT_SIZE,
  SAY_GAP,
  SENTENCE_SIZE,
  usePromptType,
} from "./usePromptType";

/**
 * The middle of the board: START on the ready screen (not an arcade
 * game's: that is in `ReadyLayer`, so it gives no `onStart`), then the
 * countdown, then the prompt, its fuse and the feedback band over it. A
 * daily challenge's round has its PHRASE or WORD tag over the prompt, and
 * `beside` next to it (the daily quiz's speaker). `alone`, with no strip
 * under it, a desktop's START sits in its middle; Matching pairs' has its
 * fuse along the top already, unlit.
 */
export function PromptBoard({
  state,
  pack,
  fuseLit,
  onStart,
  beside,
  alone = false,
}: {
  state: DuelState;
  pack: PackShell;
  fuseLit: number;
  onStart?: () => void;
  beside?: ReactNode;
  alone?: boolean;
}) {
  const board = useBoardStyles();
  const { phase, count, round } = state;
  const fuseActive = phase === "playing" || phase === "resolving";

  return (
    <View
      style={[
        styles.area,
        board?.area,
        board && alone && { paddingBottom: board.area.paddingTop },
      ]}
    >
      {board && round.board && (
        <FuseBar lit={FUSE_SEGMENTS} style={[EDGE_FUSE, styles.unlit]} />
      )}
      {phase === "idle" && onStart && <StartButton hinted onPress={onStart} />}
      {phase === "countdown" && <Countdown count={count} />}
      {fuseActive && (
        <>
          <RoundPrompt state={state} beside={beside} />
          <FuseBar lit={fuseLit} />
        </>
      )}
      <FeedbackBand state={state} pack={pack} />
    </View>
  );
}

/**
 * The round's prompt, coloured by whose heart broke and hopping (a hit) or
 * shaking (a miss) as the answer lands, with its gap and its translation.
 * Sparks burst off it on a comeback.
 */
function RoundPrompt({
  state,
  beside,
}: {
  state: DuelState;
  beside?: ReactNode;
}) {
  const t = useTranslations();
  const wide = useWide();
  const { round, outcome } = state;
  const hit = outcome?.loser === "rival";
  const lost = outcome?.loser === "you";
  const tone = hit ? styles.hit : lost ? styles.miss : null;
  const { em, text, style, blank } = usePromptType(round, hit);
  const fxKey = `${round.promptId}-${state.fxKey}`;
  const prompt = (
    <LangText t={round.prompt} {...text} style={[styles.prompt, style, tone]} />
  );

  return (
    <>
      {round.gap ? (
        <PromptFx key={fxKey} state={state} em={em}>
          <Text
            {...langProps(round.prompt.lang)}
            {...text}
            style={[
              styles.prompt,
              styles.sentence,
              { writingDirection: round.prompt.dir },
              wordBreak(round.prompt),
              style,
              tone,
            ]}
          >
            {round.gap.before}
            {/* A gap fills with the answer when the player gets it. */}
            <Text style={[styles.blank, hit && styles.hit, blank]}>
              {/* A desktop's is a box on a line, with nothing in it. */}
              {hit ? round.reveal.text : !blank && " ".repeat(6)}
            </Text>
            {round.gap.after}
          </Text>
        </PromptFx>
      ) : (
        <>
          {round.itemKind && (
            <Text style={[styles.kind, wide && { fontSize: 12 / wide.s }]}>
              {t(`daily.kind.${round.itemKind}`)}
            </Text>
          )}
          {beside == null ? (
            <PromptFx key={fxKey} state={state} em={em}>
              {prompt}
            </PromptFx>
          ) : (
            // Only the prompt animates; the speaker, keyed by the round, stays put.
            <View
              style={[
                styles.promptRow,
                wide && [styles.widePromptRow, { gap: SAY_GAP / wide.s }],
              ]}
            >
              <PromptFx key={fxKey} state={state} em={em} besideIt>
                {prompt}
              </PromptFx>
              {beside}
            </View>
          )}
        </>
      )}
      {round.translation && <Translation t={round.translation} />}
    </>
  );
}

/** A gap sentence's meaning, under it; on a desktop its size follows the window's width, as the website's. */
function Translation({ t }: { t: LangTextValue }) {
  const wide = useWide();

  return (
    <LangText
      t={t}
      style={[
        styles.translation,
        wide && {
          marginTop: -6,
          fontSize: fluid({ least: 16, vw: 3.6, most: 20 }, wide),
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  area: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    minHeight: 150,
    paddingHorizontal: 16,
    paddingTop: 8,
    // Room for the feedback band.
    paddingBottom: 60,
    overflow: "hidden",
  },
  // The website's `.fuseIdle`.
  unlit: { position: "absolute", top: 0, opacity: 0.45 },
  prompt: {
    alignSelf: "stretch",
    fontSize: PROMPT_SIZE,
    color: colors.ink,
    textAlign: "center",
  },
  promptRow: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "stretch",
    gap: 12,
  },
  // In the middle of the board together.
  widePromptRow: { justifyContent: "center" },
  kind: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.muted,
  },
  sentence: {
    fontFamily: fonts.words,
    fontSize: SENTENCE_SIZE,
    lineHeight: 38,
  },
  hit: { color: colors.playerInk },
  miss: { color: colors.rivalInk },
  blank: { textDecorationLine: "underline" },
  translation: { fontSize: 16, color: colors.muted, textAlign: "center" },
});
