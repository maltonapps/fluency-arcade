import type { FirstWords } from "@fluency-arcade/core/features/training/trainingCards";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

/** RIGHT AT LAST on the training's end: the trouble words right this time, the first few and how many more; nothing with none. */
export function RightAtLast({
  atLast: { words, more },
}: {
  atLast: FirstWords;
}) {
  const t = useTranslations();
  const wide = useWide() !== null;
  const boxes = (
    <>
      {/* Index keys: the words are fixed once the training is done. */}
      {words.map((word, i) => (
        <View key={i} style={[styles.box, wide && wideStyles.box]}>
          <LangText t={word} style={styles.word} />
        </View>
      ))}
      {more > 0 && <Text style={styles.more}>+{more}</Text>}
    </>
  );

  return (
    words.length > 0 && (
      <View style={[styles.atLast, wide && wideStyles.atLast]}>
        <Text
          accessibilityRole="header"
          style={[styles.title, wide && wideStyles.title]}
        >
          {t("training.rightAtLast")}
        </Text>
        {wide ? <View style={wideStyles.words}>{boxes}</View> : boxes}
      </View>
    )
  );
}

const styles = StyleSheet.create({
  atLast: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 12,
    rowGap: 8,
    paddingTop: 16,
  },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.ink,
  },
  box: {
    flexShrink: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: colors.playerPale,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  word: { fontSize: 18, lineHeight: 24, color: colors.ink },
  more: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.muted,
  },
});

/** The desktop sizes over `styles`: the words wrap beside the title. */
const wideStyles = StyleSheet.create({
  atLast: { flexWrap: "nowrap", alignItems: "baseline", paddingTop: 18 },
  title: { fontSize: 12 },
  words: {
    flexShrink: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  box: { maxWidth: "100%" },
});
