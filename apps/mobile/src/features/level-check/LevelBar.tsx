import {
  type LevelCheckState,
  stepCount,
  stepNumber,
} from "@fluency-arcade/core/features/level-check/levelCheck";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PageBack } from "@/components/PageBack";
import { PixelButton } from "@/components/ui/PixelButton";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** Where the check is taken: the first screen (SKIP), or a retake from a game's HOW TO PLAY (BACK). */
export type LevelPlace = "first" | "retake";

/**
 * The level check's top bar (boards Lv59Kit, Lv59BPhone): BACK on a retake
 * only, the FIND YOUR LEVEL strip, the step (one more where `topicsFollow`,
 * which the result and TOPICS YOU KNOW? then show too, #1339), and SKIP on a
 * first visit until the result.
 */
export function LevelBar({
  step,
  scriptAsked,
  topicsFollow,
  place,
  busy,
  onBack,
}: {
  step: LevelCheckState["step"];
  /** Whether CAN YOU READ …? is asked, which counts one more step. */
  scriptAsked: boolean;
  /** Whether TOPICS YOU KNOW? comes after the result, as the check's last step. */
  topicsFollow: boolean;
  place: LevelPlace;
  /** Saving and leaving: BACK and SKIP do nothing more. */
  busy: boolean;
  /** BACK on a retake, SKIP on a first visit. */
  onBack: () => void;
}) {
  const t = useTranslations();
  const number = stepNumber(step, scriptAsked, topicsFollow);
  const of = stepCount(scriptAsked, topicsFollow);
  const ended = step === "result" || step === "topics";

  return (
    <>
      <View style={styles.bar}>
        {place === "retake" && (
          <PageBack disabled={busy} onPress={onBack} style={styles.back} />
        )}
        <View style={styles.corner}>
          {number !== null && (
            <Text
              accessibilityLabel={t("levelCheck.step", { n: number, of })}
              style={styles.step}
            >
              {t("levelCheck.stepShort", { n: number, of })}
            </Text>
          )}
          {place === "first" && !ended && (
            <PixelButton
              variant="quiet"
              label={t("levelCheck.skip")}
              disabled={busy}
              onPress={onBack}
              style={styles.skip}
              labelStyle={styles.skipLabel}
            />
          )}
        </View>
      </View>
      <Text accessibilityRole="header" style={styles.strip}>
        {t("levelCheck.title")}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", minHeight: 44, gap: 12 },
  back: { minWidth: 44, paddingHorizontal: 12 },
  // On its own row, as the web's is on a phone.
  strip: {
    marginTop: 14,
    // Room for its shadow.
    marginRight: 8,
    paddingVertical: 8,
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 5,
    textAlign: "center",
    color: colors.ink,
    backgroundColor: colors.player,
    borderWidth: BORDER,
    borderColor: colors.player,
    boxShadow: pixelShadow(6),
  },
  corner: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 12,
  },
  step: {
    fontFamily: fonts.pixel,
    fontSize: 15,
    letterSpacing: 2,
    color: colors.line,
  },
  skip: { paddingHorizontal: 14 },
  skipLabel: { letterSpacing: 1 },
});
