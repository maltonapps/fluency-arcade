import type { DuelState } from "@fluency-arcade/core/game/duel";
import { feedbackBandContent } from "@fluency-arcade/core/game/feedbackBandContent";
import { langText } from "@fluency-arcade/core/game/types";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { type ComponentProps, type ReactNode, useState } from "react";
import { Animated, StyleSheet, Text } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { BAND_STEPS, fitStep } from "@/lib/fitStep";
import { pixelWidth } from "@/lib/pickFont";
import { keyframes } from "@/lib/pixelSteps";
import { useAnnounce } from "@/lib/useAnnounce";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { useWide } from "@/lib/WideScreen";
import { boardRoom } from "@/lib/wideSize";
import { BORDER, colors, fonts } from "@/theme/theme";

import { useBoardStyles } from "./boardStyles";
import { COVER, coverFont } from "./coverFont";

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
}: {
  state: DuelState;
  pack: PackShell;
  /** The size of the answer row the band covers whole, its label over a word that may be a whole sentence (Red pen). */
  cover?: { width: number; height: number };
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
    >
      <Text
        allowFontScaling={!cover}
        style={[styles.label, board?.bandLabel, cover && styles.coverLabel]}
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

/** A band's word, on one line beside its label: a phone shrinks it itself, and a desktop's is worked out, by the website's steps. */
function BandWord({
  t,
  label,
}: {
  t: ComponentProps<typeof LangText>["t"];
  label: string;
}) {
  const wide = useWide();
  const board = useBoardStyles();

  if (!wide || !board) {
    return (
      <LangText
        t={t}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={styles.word}
      />
    );
  }

  const { fontSize, letterSpacing } = board.bandLabel;
  const { fontSize: most } = board.bandWord;
  const taken =
    pixelWidth(label, fontSize, letterSpacing) +
    styles.band.columnGap +
    2 * Number(board.band.paddingHorizontal);
  const font =
    most * fitStep([t.text], most, boardRoom(wide) - taken, BAND_STEPS);

  return (
    <LangText
      t={t}
      style={[styles.word, { fontSize: font, lineHeight: font }]}
    />
  );
}

/** A covering band's word, at the size that keeps it whole. */
function CoverWord({
  t,
  cover,
}: {
  t: ComponentProps<typeof LangText>["t"];
  cover: { width: number; height: number };
}) {
  const font = coverFont(t.text, cover);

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
  children,
}: {
  color: string;
  cover: { height: number } | undefined;
  children: ReactNode;
}) {
  const still = useReduceMotion();
  const board = useBoardStyles();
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
        cover && styles.cover,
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
    columnGap: 14,
    rowGap: 2,
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderTopWidth: BORDER,
    borderColor: colors.ink,
  },
  label: {
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 2,
    color: colors.ink,
  },
  cover: {
    top: 0,
    flexDirection: "column",
    flexWrap: "nowrap",
    rowGap: COVER.gap,
    paddingHorizontal: COVER.padX,
    paddingVertical: COVER.padY,
    borderTopWidth: 0,
  },
  coverLabel: { lineHeight: COVER.label },
  coverWord: { color: colors.ink, textAlign: "center" },
  word: { flexShrink: 1, fontSize: 26, color: colors.ink },
});
