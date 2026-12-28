import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { SoundButton } from "@/features/sound/SoundButton";
import { colors, fonts } from "@/theme/theme";

/** BACK's pixel `<`, the web's 4 × 7 chevron. */
const CHEVRON = [
  "0001",
  "0010",
  "0100",
  "1000",
  "0100",
  "0010",
  "0001",
] as const;

/**
 * The game bar of a screen with no HUD (the daily learn screen): BACK's
 * frameless `<`, then `lead` beside it (its DAILY strip), `status` at the
 * right, and the sound button.
 */
export function FrameBar({
  onBack,
  backLabel,
  lead,
  status,
}: {
  onBack: () => void;
  backLabel?: string;
  lead?: ReactNode;
  status?: ReactNode;
}) {
  return (
    <View style={styles.bar}>
      <BackButton onBack={onBack} label={backLabel} />
      {lead}
      <View style={styles.status}>{status}</View>
      <SoundButton frameless />
    </View>
  );
}

/** A desktop's bar above the board, as the website's `DuelModeBar`: BACK with its word, and the sound button. */
export function ModeBar({
  s,
  onBack,
  backLabel,
}: {
  s: number;
  onBack: () => void;
  backLabel?: string;
}) {
  const t = useTranslations();

  return (
    <View style={[styles.modeBar, { height: Math.max(44, 38 * s) }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={backLabel ?? t("nav.backAria")}
        onPress={onBack}
        style={[styles.modeBack, { gap: 8 * s, paddingHorizontal: 6 * s }]}
      >
        {({ hovered }) => (
          <>
            <PixelArt
              rows={CHEVRON}
              px={2 * s}
              color={hovered ? colors.accent : colors.line}
            />
            <Text
              style={[
                styles.modeBackText,
                { fontSize: 16 * s },
                hovered && styles.modeBackHover,
              ]}
            >
              {t("nav.back")}
            </Text>
          </>
        )}
      </Pressable>
      <SoundButton frameless px={(16 * s) / 7} />
    </View>
  );
}

/** BACK: the frameless pixel `<`, accent while pressed; on the light board (`onBoard`), muted, dark while pressed. */
export function BackButton({
  onBack,
  label,
  onBoard = false,
}: {
  onBack: () => void;
  label?: string;
  onBoard?: boolean;
}) {
  const t = useTranslations();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? t("menuAria")}
      onPress={onBack}
      style={styles.back}
    >
      {({ pressed }) => (
        <PixelArt
          rows={CHEVRON}
          px={2}
          color={
            onBoard
              ? pressed
                ? colors.ink
                : colors.muted
              : pressed
                ? colors.accent
                : colors.line
          }
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    // In line with the board's right edge, clear of its shadow.
    marginRight: 8,
  },
  status: { flex: 1, alignItems: "flex-end" },
  back: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 44,
    minHeight: 44,
  },
  modeBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modeBack: { flexDirection: "row", alignItems: "center", height: "100%" },
  modeBackText: { fontFamily: fonts.pixel, color: colors.board },
  modeBackHover: { color: colors.accent },
});
