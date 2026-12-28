import type { AskedScript } from "@fluency-arcade/core/features/level-check/levelCheck";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PageBack } from "@/components/PageBack";
import { PixelButton } from "@/components/ui/PixelButton";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/**
 * The script lesson's top bar (board ko-D at phone size, the web's
 * `ScriptBar`): BACK, the LEARN … strip, n/m (as wide as its last value, so
 * the strip never moves; TONES while the tones are taught, `group` null,
 * #1053) and SKIP, which leaves as BACK does. `group` is 0-based.
 */
export function ScriptBar({
  script,
  group,
  of,
  onLeave,
}: {
  script: AskedScript;
  group: number | null;
  of: number;
  onLeave: () => void;
}) {
  const t = useTranslations();

  return (
    <View style={styles.bar}>
      <PageBack onPress={onLeave} style={styles.back} />
      <Text accessibilityRole="header" style={styles.strip}>
        {t(`script.${script}.title`)}
      </Text>
      <View style={styles.corner}>
        {group == null ? (
          <Text style={styles.step}>{t("script.tones")}</Text>
        ) : (
          <View
            accessible
            accessibilityLabel={t("script.group", { n: group + 1, of })}
          >
            <Text style={[styles.step, styles.widest]}>
              {t("script.groupShort", { n: of, of })}
            </Text>
            <Text style={[styles.step, styles.shown]}>
              {t("script.groupShort", { n: group + 1, of })}
            </Text>
          </View>
        )}
        <PixelButton
          variant="quiet"
          label={t("script.skip")}
          onPress={onLeave}
          style={styles.skip}
          labelStyle={styles.skipLabel}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", minHeight: 44, gap: 8 },
  back: { minWidth: 44, paddingHorizontal: 12 },
  // Gives way to n/m and SKIP: on a 320dp phone it wraps onto two lines between its words (#1044).
  strip: {
    flexShrink: 1,
    paddingHorizontal: 6,
    paddingVertical: 6,
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    letterSpacing: 1,
    textAlign: "center",
    color: colors.ink,
    backgroundColor: colors.player,
    borderWidth: BORDER,
    borderColor: colors.player,
    boxShadow: pixelShadow(4),
  },
  corner: {
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
  },
  step: {
    fontFamily: fonts.pixel,
    fontSize: 15,
    letterSpacing: 2,
    color: colors.line,
  },
  /*
   * Holds the room of m/m with no height; the value shown sits under it in
   * the flow, on the right, so the column is as wide as either. Laid over it
   * (`position: "absolute"`), Android wrapped m/m itself: 10/1 over 0 (#1052).
   */
  widest: { height: 0, opacity: 0 },
  shown: { textAlign: "right" },
  skip: { paddingHorizontal: 10 },
  skipLabel: { letterSpacing: 1 },
});
