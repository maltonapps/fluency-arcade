import type { DuelState } from "@fluency-arcade/core/game/duel";
import { feedbackBandContent } from "@fluency-arcade/core/game/feedbackBandContent";
import { langText } from "@fluency-arcade/core/game/types";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { type ComponentProps, type ReactNode, useState } from "react";
import { Animated, StyleSheet, Text } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { keyframes } from "@/lib/pixelSteps";
import { useAnnounce } from "@/lib/useAnnounce";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { BORDER, colors, fonts } from "@/theme/theme";

import { BAND, BandWord } from "./BandWord";
import { useBoardStyles } from "./boardStyles";
import { COVER, coverFont, overAnswers } from "./coverFont";

/** The row a band covers; one no taller than its answers (`low`, Red pen's) leaves less room round the words on a desktop. */
interface Cover {
  width: number;
  height: number;
  low?: boolean;
}

/** A covering band's sizes on this screen. */
function useCoverSizes(cover: Cover | undefined) {
  const board = useBoardStyles();

  if (!board) {
    return COVER;
  }

  return cover?.low ? overAnswers(board.cover, cover.height) : board.cover;
}

const TONE = {
  right: colors.player,
  wrong: colors.rival,
  stage: colors.accent,
} as const;

/**
 * The band over the bottom of the prompt after an outcome: one pixel label
 * and one target- or base-language word (the round's answer, or one of the
 * pack's feedback words). Nothing shows while playing; which band shows is
 * core's `feedbackBandContent`. Each band slides up into place (the web's
 * `bandIn`).
 */
export function FeedbackBand({
  state,
  pack,
  cover,
  under = false,
}: {
  state: DuelState;
  pack: PackShell;
  /** Takes its own room under the board's tiles, not over them (Matching pairs on a desktop). */
  under?: boolean;
  /** The size of the answer row the band covers whole, its label over a word that may be a whole sentence (Red pen). */
  cover?: Cover;
}) {
  const t = useTranslations();
  const board = useBoardStyles();
  const band = feedbackBandContent(state, t);
  const word =
    band?.word === "reveal"
      ? state.round.reveal
      : band?.word &&
        langText(
          pack.meta.target,
          pack.feedback[band.word] ?? pack.feedback.correct,
        );

  useAnnounce(
    band ? [band.label, word?.text].filter(Boolean).join(" ") : undefined,
  );

  if (!band) {
    return null;
  }

  return (
    <SlideIn
      key={`${state.phase}-${state.fxKey}`}
      color={TONE[band.tone]}
      cover={cover}
      under={under}
    >
      <Text
        allowFontScaling={!cover}
        style={[
          styles.label,
          board?.bandLabel,
          cover && { lineHeight: (board?.cover ?? COVER).label },
        ]}
      >
        {band.label}
      </Text>
      {word && cover && (
        <CoverWord t={{ ...word, reading: undefined }} cover={cover} />
      )}
      {word && !cover && (
        <BandWord t={{ ...word, reading: undefined }} label={band.label} />
      )}
    </SlideIn>
  );
}

/** A covering band's word, at the size that keeps it whole. */
function CoverWord({
  t,
  cover,
}: {
  t: ComponentProps<typeof LangText>["t"];
  cover: Cover;
}) {
  const font = coverFont(t.text, cover, useCoverSizes(cover));

  return (
    <LangText
      t={t}
      allowFontScaling={false}
      style={[styles.coverWord, { fontSize: font, lineHeight: font * 1.2 }]}
    />
  );
}

/** The web's `bandIn`: 160 ms, up from its own height below in 2 steps. */
const BAND_IN = { ms: 160, ...keyframes([0, 1], 2) };

/** The band itself, mounted afresh for each outcome; still with Reduce Motion. */
function SlideIn({
  color,
  cover,
  under,
  children,
}: {
  color: string;
  cover: Cover | undefined;
  under: boolean;
  children: ReactNode;
}) {
  const still = useReduceMotion();
  const board = useBoardStyles();
  const { gap, padX, padY } = useCoverSizes(cover);
  // Its own height once laid out; the band's least until then.
  const [height, setHeight] = useState(cover?.height ?? styles.band.minHeight);
  const clock = useSpriteClock({
    ms: BAND_IN.ms,
    easing: BAND_IN.easing,
    still,
    once: true,
    rest: "end",
  });
  const translateY = clock.interpolate({
    inputRange: BAND_IN.inputRange,
    outputRange: [height, 0],
  });

  return (
    <Animated.View
      accessible
      accessibilityLiveRegion="polite"
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
      style={[
        styles.band,
        board?.band,
        under && styles.under,
        cover && [
          styles.cover,
          { rowGap: gap, paddingHorizontal: padX, paddingVertical: padY },
        ],
        { backgroundColor: color },
        { transform: [{ translateY }] },
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  band: {
    position: "absolute",
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    columnGap: BAND.gap,
    rowGap: 2,
    minHeight: 56,
    paddingHorizontal: BAND.pad,
    paddingVertical: 6,
    borderTopWidth: BORDER,
    borderColor: colors.ink,
  },
  label: {
    fontFamily: fonts.pixelBold,
    ...BAND.label,
    color: colors.ink,
  },
  under: { position: "relative", alignSelf: "stretch" },
  cover: {
    top: 0,
    flexDirection: "column",
    flexWrap: "nowrap",
    borderTopWidth: 0,
  },
  coverWord: { color: colors.ink, textAlign: "center" },
});
