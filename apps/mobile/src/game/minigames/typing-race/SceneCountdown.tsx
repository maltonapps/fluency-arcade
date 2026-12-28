import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Zoomed } from "@/components/Zoomed";
import { Beat } from "@/features/duel/Countdown";
import { useAnnounce } from "@/lib/useAnnounce";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** A desktop's 3 · 2 · 1 · GO! over the scene (round 77, the website's `ArcadeCountdown`): one gold box, the same height for each. */
export function SceneCountdown({ count }: { count: number }) {
  const t = useTranslations();
  const counting = count > 0 ? String(count) : t("countdownGo");

  useAnnounce(counting);

  return (
    <View style={styles.over}>
      <Zoomed>
        <Beat key={count}>
          <Text
            accessibilityLiveRegion="assertive"
            style={[styles.box, count > 0 ? styles.number : styles.go]}
          >
            {counting}
          </Text>
        </Beat>
      </Zoomed>
    </View>
  );
}

const styles = StyleSheet.create({
  over: {
    ...StyleSheet.absoluteFill,
    zIndex: 13,
    alignItems: "center",
    justifyContent: "center",
    pointerEvents: "none",
  },
  box: {
    paddingVertical: 10,
    fontFamily: fonts.pixelBold,
    lineHeight: 140,
    letterSpacing: 6,
    color: colors.ink,
    textAlign: "center",
    backgroundColor: colors.accent,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(6, colors.ink),
  },
  number: { minWidth: 163, paddingHorizontal: 32, fontSize: 140 },
  go: { paddingHorizontal: 20, fontSize: 84 },
});
