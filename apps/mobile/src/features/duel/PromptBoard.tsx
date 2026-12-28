import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { langProps } from "@/lib/langProps";
import { colors, fonts } from "@/theme/theme";

import { Countdown } from "./Countdown";
import { FeedbackBand } from "./FeedbackBand";
import { FuseBar } from "./FuseBar";
import { PromptFx, useFittedSize } from "./PromptFx";
import { StartButton } from "./StartButton";

/**
 * The middle of the board: START on the ready screen (not an arcade
 * game's: that is in `ReadyLayer`, so it gives no `onStart`), then the
 * countdown, then the prompt, its fuse and the feedback band over it. A
 * daily challenge's round has its PHRASE or WORD tag over the prompt, and
 * `beside` next to it (the daily quiz's speaker).
 */
export function PromptBoard({
  state,
  pack,
  fuseLit,
  onStart,
  beside,
}: {
  state: DuelState;
  pack: PackShell;
  fuseLit: number;
  onStart?: () => void;
  beside?: ReactNode;
}) {
  const { phase, count } = state;
  const fuseActive = phase === "playing" || phase === "resolving";

  return (
    <View style={styles.area}>
      {phase === "idle" && onStart && <StartButton onPress={onStart} />}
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
  const { round, outcome } = state;
  const hit = outcome?.loser === "rival";
  const lost = outcome?.loser === "you";
  const tone = hit ? styles.hit : lost ? styles.miss : null;
  const size = round.gap ? styles.sentence.fontSize : styles.prompt.fontSize;
  const { fitted, onTextLayout } = useFittedSize(size);
  const fxKey = `${round.promptId}-${state.fxKey}`;
  const prompt = (
    <LangText
      t={round.prompt}
      onTextLayout={onTextLayout}
      numberOfLines={round.prompt.reading == null ? 2 : 3}
      adjustsFontSizeToFit
      minimumFontScale={0.4}
      style={[styles.prompt, tone]}
    />
  );

  return (
    <>
      {round.gap ? (
        <PromptFx key={fxKey} state={state} em={fitted}>
          <Text
            {...langProps(round.prompt.lang)}
            onTextLayout={onTextLayout}
            numberOfLines={3}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
            style={[
              styles.prompt,
              styles.sentence,
              { writingDirection: round.prompt.dir },
              tone,
            ]}
          >
            {round.gap.before}
            {/* A gap fills with the answer when the player gets it. */}
            <Text style={[styles.blank, hit && styles.hit]}>
              {hit ? round.reveal.text : " ".repeat(6)}
            </Text>
            {round.gap.after}
          </Text>
        </PromptFx>
      ) : (
        <>
          {round.itemKind && (
            <Text style={styles.kind}>{t(`daily.kind.${round.itemKind}`)}</Text>
          )}
          {beside == null ? (
            <PromptFx key={fxKey} state={state} em={fitted}>
              {prompt}
            </PromptFx>
          ) : (
            // Only the prompt animates; the speaker, keyed by the round, stays put.
            <View style={styles.promptRow}>
              <PromptFx key={fxKey} state={state} em={fitted} besideIt>
                {prompt}
              </PromptFx>
              {beside}
            </View>
          )}
        </>
      )}
      {round.translation && (
        <LangText t={round.translation} style={styles.translation} />
      )}
    </>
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
  prompt: {
    alignSelf: "stretch",
    fontSize: 40,
    color: colors.ink,
    textAlign: "center",
  },
  promptRow: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "stretch",
    gap: 12,
  },
  kind: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.muted,
  },
  sentence: { fontFamily: fonts.words, fontSize: 30, lineHeight: 38 },
  hit: { color: colors.playerInk },
  miss: { color: colors.rivalInk },
  blank: { textDecorationLine: "underline" },
  translation: { fontSize: 16, color: colors.muted, textAlign: "center" },
});
