import type { RoadSignsState } from "@fluency-arcade/core/features/road-signs/roadSigns";
import { StyleSheet, Text, View } from "react-native";
import { useFormatter, useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { Zoomed } from "@/components/Zoomed";
import { imageProps } from "@/lib/ariaProps";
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
    <Zoomed style={styles.chipRow}>
      <Text
        {...imageProps(t("roadSigns.signTimeAria", { seconds }))}
        style={styles.chip}
      >
        {t("roadSigns.signTime", { seconds })}
      </Text>
    </Zoomed>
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
        <Zoomed>
          <View style={styles.card}>
            <LangText t={round.prompt} style={styles.cardWord} />
            <LangText t={round.reveal} style={styles.cardMeaning} />
          </View>
        </Zoomed>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // On a desktop, the scene's top edge: the chip is placed from it.
  chipRow: { position: "absolute", top: 0, right: 0, left: 0, height: 0 },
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
