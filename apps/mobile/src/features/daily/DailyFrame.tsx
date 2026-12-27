import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { FrameBar } from "@/features/duel/DuelFrame";
import { colors, fonts, pixelShadow } from "@/theme/theme";

import { PixelFlame } from "./PixelFlame";

/** The learn screen's frame: the bar with BACK, the DAILY strip, the streak's number once it is read, and the sound button. */
export function DailyFrame({
  onBack,
  streak,
  children,
}: {
  onBack: () => void;
  /** Absent while the daily status is read. */
  streak?: number;
  children: ReactNode;
}) {
  const t = useTranslations();

  return (
    <Screen>
      <FrameBar
        onBack={onBack}
        backLabel={t("nav.backAria")}
        lead={<Text style={styles.strip}>{t("daily.tag")}</Text>}
        status={streak !== undefined && <StreakCount streak={streak} />}
      />
      {children}
    </Screen>
  );
}

/** The daily challenge while its status is read (#1425): its frame, with BACK. Screen readers hear LOADING under it. */
export function DailyWaiting({ onBack }: { onBack: () => void }) {
  const t = useTranslations();

  return (
    <DailyFrame onBack={onBack}>
      <View
        accessible
        accessibilityLabel={t("nav.loading")}
        accessibilityState={{ busy: true }}
        style={styles.waiting}
      />
    </DailyFrame>
  );
}

/** The streak in the bar: the flame and just its number, as on the web's phone. */
function StreakCount({ streak }: { streak: number }) {
  const t = useTranslations();

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t("daily.learn.streakAria", { n: streak })}
      style={styles.streak}
    >
      <PixelFlame />
      <Text style={styles.streakNumber}>{streak}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  waiting: { flex: 1 },
  // The DAILY strip beside BACK, in the daily challenge's colour.
  strip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    letterSpacing: 3,
    color: colors.ink,
    backgroundColor: colors.player,
    boxShadow: pixelShadow(4),
  },
  streak: { flexDirection: "row", alignItems: "center", gap: 8 },
  streakNumber: {
    fontFamily: fonts.pixel,
    fontSize: 17,
    letterSpacing: 2,
    color: colors.board,
  },
});
