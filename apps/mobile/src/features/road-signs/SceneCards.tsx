import type { RoadSignsState } from "@fluency-arcade/core/features/road-signs/roadSigns";
import { StyleSheet, Text, View } from "react-native";
import { useFormatter, useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { useAnnounce } from "@/lib/useAnnounce";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { SIGN } from "./roadLayout";

/** The sign time now, in the scene's corner. */
export function SignTimeChip({ ms }: { ms: number }) {
  const t = useTranslations();
  const seconds = useFormatter().number(ms / 1000, {
    maximumFractionDigits: 2,
  });

  return (
    <Text
      accessibilityLabel={t("roadSigns.signTimeAria", { seconds })}
      style={styles.chip}
    >
      {t("roadSigns.signTime", { seconds })}
    </Text>
  );
}

/** The card after an outcome, where the sign stood: the word over its meaning. */
export function OutcomeCard({
  state: { phase, outcome, round },
  bottom,
}: {
  state: RoadSignsState;
  bottom: number;
}) {
  const shown = phase === "resolving" && outcome != null;

  useAnnounce(shown ? `${round.prompt.text}. ${round.reveal.text}` : undefined);

  return (
    <View
      accessibilityLiveRegion="polite"
      pointerEvents="none"
      style={[styles.cardSlot, { bottom }]}
    >
      {shown && (
        <View style={styles.card}>
          <LangText t={round.prompt} style={styles.cardWord} />
          <LangText t={round.reveal} style={styles.cardMeaning} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    position: "absolute",
    top: 10,
    right: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 1,
    color: colors.ink,
    backgroundColor: colors.board,
    borderWidth: 3,
    borderColor: colors.ink,
    boxShadow: pixelShadow(3, colors.ink),
  },
  cardSlot: {
    position: "absolute",
    right: SIGN.margin,
    left: SIGN.margin,
    alignItems: "center",
  },
  card: {
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: colors.white,
    borderWidth: BORDER,
    borderColor: colors.line,
    boxShadow: pixelShadow(4, colors.ink),
  },
  cardWord: {
    fontSize: 26,
    lineHeight: 30,
    color: colors.ink,
    textAlign: "center",
  },
  cardMeaning: { fontSize: 17, color: colors.muted, textAlign: "center" },
});
