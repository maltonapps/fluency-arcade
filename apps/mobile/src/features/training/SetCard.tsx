import type { TrainingReason } from "@fluency-arcade/core/features/training/training";
import type { TrainingCard } from "@fluency-arcade/core/features/training/trainingCards";
import { trainingSetName } from "@fluency-arcade/core/features/training/trainingSetName";
import { modeName } from "@fluency-arcade/core/game/modeName";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, type TextStyle, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { LEAST_FONT } from "@/lib/fitStep";
import { pickFont } from "@/lib/pickFont";
import { useTablet } from "@/lib/useTablet";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { useWideTraining } from "./TrainingScreen";

/** Each reason's band, the web's (`training.module.css`): its colour mixed with white. */
const BAND: Record<TrainingReason["kind"], string> = {
  due: "#ffb4c2",
  trouble: "#ffe99f",
  topic: "#a8ede3",
  way: "#ded4e4",
  new: "#ffcaa8",
};

/** The words' type on a desktop, bold as the website's: they shrink before one is broken inside itself. Null on a phone's or a tablet's layout. */
function useWideWord(words: TrainingCard["words"]): TextStyle | null {
  const wide = useWideTraining();

  if (!wide) {
    return null;
  }

  const fontSize = pickFont(
    words.map((word) => word.text),
    {
      width: wide.card - 2 * (BORDER + WIDE_PAD),
      height: Infinity,
      fontScale: 1,
      most: 21,
      least: LEAST_FONT,
    },
  );

  return { fontSize, fontWeight: "700", lineHeight: fontSize * 1.2 };
}

/** One set on the start screen (round 80, boards training-start-*): why it was picked on a coloured band, its first words and how many more, and the game that asks them. */
export function SetCard({
  card: { reason, game, words, more },
  pack,
}: {
  card: TrainingCard;
  pack: Pick<PackShell, "meta">;
}) {
  const t = useTranslations();
  const wide = useWideTraining();
  const tablet = useTablet();
  const wideWord = useWideWord(words);

  return (
    <View style={[styles.card, !tablet && styles.phoneCard, wide?.shadow]}>
      <View
        style={[
          styles.band,
          tablet && styles.tabletBand,
          wide && wideStyles.band,
          { backgroundColor: BAND[reason.kind] },
        ]}
      >
        <Text
          accessibilityRole="header"
          style={[
            styles.name,
            tablet && styles.tabletName,
            wide && wideStyles.name,
          ]}
        >
          {trainingSetName(reason, pack, t)}
        </Text>
      </View>
      <View
        style={[
          styles.words,
          tablet && styles.tabletWords,
          wide && wideStyles.words,
        ]}
      >
        {/* Index keys: the card's words are fixed. */}
        {words.map((word, i) => (
          <LangText
            key={i}
            t={word}
            style={[styles.word, tablet && styles.tabletWord, wideWord]}
          />
        ))}
        {more > 0 && (
          <Text style={[styles.more, tablet && !wide && styles.tabletMore]}>
            +{more}
          </Text>
        )}
      </View>
      <Text
        style={[
          styles.game,
          tablet && styles.tabletGame,
          wide && wideStyles.game,
        ]}
      >
        {modeName(t, game)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8),
  },
  // Its share of the spare height, and never less than its text.
  phoneCard: {
    flexGrow: 1,
    flexShrink: 0,
    flexBasis: "auto",
    maxHeight: 240,
    boxShadow: pixelShadow(6),
  },
  band: {
    justifyContent: "center",
    minHeight: 34,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderBottomWidth: 3,
    borderColor: colors.ink,
  },
  tabletBand: { minHeight: 55, paddingHorizontal: 17 },
  name: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.ink,
  },
  tabletName: { fontSize: 15 },
  words: {
    flexGrow: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    alignContent: "center",
    columnGap: 14,
    rowGap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  tabletWords: {
    flexDirection: "column",
    flexWrap: "nowrap",
    // Full-width words: Android cut the last letter off one as wide as its text.
    alignItems: "stretch",
    justifyContent: "center",
    rowGap: 10,
    paddingHorizontal: 17,
    paddingVertical: 12,
  },
  word: { fontSize: 21, lineHeight: 26, color: colors.ink },
  tabletWord: { fontSize: 26, lineHeight: 32 },
  more: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.muted,
  },
  tabletMore: { fontSize: 16 },
  game: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.ink,
    borderTopWidth: 2,
    borderColor: colors.track,
  },
  tabletGame: { paddingHorizontal: 17, paddingVertical: 11, fontSize: 15 },
});

/** The room at each side of a desktop card's words. */
const WIDE_PAD = 14;

/** The desktop sizes over a tablet's. */
const wideStyles = StyleSheet.create({
  band: { minHeight: 44, paddingHorizontal: 14 },
  name: { fontSize: 12, lineHeight: 14.4 },
  words: { rowGap: 8, paddingHorizontal: WIDE_PAD, paddingVertical: 10 },
  game: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 12.5,
    lineHeight: 17.5,
  },
});
