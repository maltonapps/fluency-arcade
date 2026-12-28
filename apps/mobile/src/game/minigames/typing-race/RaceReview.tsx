import {
  missMeaning,
  typedLetters,
} from "@fluency-arcade/core/game/minigames/typing-race/raceInput";
import type { RaceMiss } from "@fluency-arcade/core/game/minigames/typing-race/raceRounds";
import { langText } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { MarkLine, ReviewHeading } from "@/features/duel/ReviewParts";
import { langProps } from "@/lib/langProps";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

/** The line heights of a word and of what was typed. */
const SHOWN_LINE = 29;
const TYPED_LINE = 24;

/** The mistyped words at game over: each word after a tick, what was typed struck with its wrong letters red (round 68), and its meaning. */
export function RaceReview({
  misses,
  pack,
}: {
  misses: RaceMiss[];
  pack: LanguagePack;
}) {
  const t = useTranslations();
  const { target, base } = pack.meta;
  const wide = useWide();

  return (
    <View>
      <ReviewHeading>{t("toReview")}</ReviewHeading>
      {/* Index keys: the list is fixed while shown. */}
      <View style={wide && styles.columns}>
        {misses.map((miss, i) => (
          <View
            key={i}
            style={wide && [styles.column, wide.upright && styles.half]}
          >
            <View style={styles.row}>
              <MarkLine mark="tick" lineHeight={SHOWN_LINE}>
                <LangText
                  t={langText(target, miss.shown)}
                  style={styles.shown}
                />
              </MarkLine>
              <MarkLine mark="cross" lineHeight={TYPED_LINE}>
                <Text
                  {...langProps(target.code)}
                  accessibilityLabel={`${t("youAnswered")} ${miss.typed}`}
                  style={[styles.typed, { writingDirection: target.dir }]}
                >
                  {/* Index keys: a word's letters keep their places. */}
                  {typedLetters(miss.shown, miss.typed).map(
                    ({ ch, right }, j) => (
                      <Text key={j} style={right ? null : styles.wrong}>
                        {ch}
                      </Text>
                    ),
                  )}
                </Text>
              </MarkLine>
              <LangText
                t={langText(base, missMeaning(pack, miss))}
                style={styles.meaning}
              />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // A desktop's list: three across, two on a tablet held upright, 24 apart.
  columns: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -12 },
  column: { width: "33.33%", paddingHorizontal: 12 },
  half: { width: "50%" },
  row: {
    gap: 2,
    paddingVertical: 12,
    borderTopWidth: 4,
    borderColor: colors.track,
  },
  shown: {
    flex: 1,
    fontSize: 23,
    lineHeight: SHOWN_LINE,
    color: colors.ink,
  },
  typed: {
    flex: 1,
    fontFamily: fonts.words,
    fontSize: 18,
    lineHeight: TYPED_LINE,
    color: colors.ink,
    textDecorationLine: "line-through",
    textDecorationColor: colors.wrongInk,
  },
  wrong: { color: colors.wrongInk, backgroundColor: colors.wrongPale },
  meaning: { fontSize: 14, lineHeight: 18, color: colors.muted },
});
