import type { ComponentProps, ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Loading } from "@/components/Loading";
import { Screen } from "@/components/Screen";
import { Zoomed } from "@/components/Zoomed";
import { DuelFrame } from "@/features/duel/DuelFrame";
import { FrameBar } from "@/features/duel/FrameBars";
import { useKey } from "@/lib/useKey";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts, pixelShadow } from "@/theme/theme";

import { PixelFlame } from "./PixelFlame";

/** The learn screen's frame: the bar with BACK, the DAILY strip, the streak's number once it is read (N DAY STREAK on a desktop), and the sound button. */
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
  const wide = useWide() !== null;
  const status = streak !== undefined && <StreakCount streak={streak} />;

  // A desktop bar's BACK has its own.
  useKey("Escape", onBack, !wide);

  return (
    <Screen>
      {wide ? (
        <DailyBar onBack={onBack} status={status} />
      ) : (
        <FrameBar
          onBack={onBack}
          backLabel={t("nav.backAria")}
          lead={<Text style={styles.strip}>{t("daily.tag")}</Text>}
          status={status}
        />
      )}
      {children}
    </Screen>
  );
}

/** A desktop's bar, on the learn screen and over the quiz's board (the website's `DailyTopBar`): BACK, the DAILY strip, `status` and the sound button. */
export function DailyBar({
  onBack,
  escape,
  status,
}: {
  onBack: () => void;
  /** Whether Escape is BACK now. */
  escape?: boolean;
  status?: ReactNode;
}) {
  const t = useTranslations();

  return (
    <AreaHeader
      title={t("daily.tag")}
      strip={colors.player}
      onBack={onBack}
      escape={escape}
      status={status}
      account={false}
    />
  );
}

/** The daily challenge while its status is read (#1425): its frame, with BACK, or a desktop's empty board where the `quiz` opens. Screen readers hear LOADING under it. */
export function DailyWaiting({
  quiz,
  onBack,
}: {
  quiz: boolean;
  onBack: () => void;
}) {
  const wide = useWide() !== null;

  if (quiz && wide) {
    return (
      <Screen game>
        <DuelFrame onBack={onBack} bar={<QuizBar onBack={onBack} />}>
          <Loading />
        </DuelFrame>
      </Screen>
    );
  }

  return (
    <DailyFrame onBack={onBack}>
      <Loading />
    </DailyFrame>
  );
}

/** `DailyBar` at the window's step, over the quiz's board, which `Screen` doesn't draw at it. */
export const QuizBar = (props: ComponentProps<typeof DailyBar>) => (
  <Zoomed>
    <DailyBar {...props} />
  </Zoomed>
);

/** The website's flame in a desktop's bar: its 8 rows 21 high. */
const WIDE_FLAME = { color: colors.accent, px: 21 / 8 };

/** The streak's type, and the most letters a narrow window's bar has room for at that size, beside the longest BACK and DAILY strip: a longer one is set smaller. */
const STREAK = { font: 17, letters: 12 };

/** The streak in the bar: the flame and just its number, as on the web's phone, or N DAY STREAK on a desktop. */
function StreakCount({ streak }: { streak: number }) {
  const t = useTranslations();
  const wide = useWide();
  const text = wide ? t("daily.learn.streak", { n: streak }) : String(streak);
  const fit = wide?.shortBar ? Math.min(1, STREAK.letters / text.length) : 1;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t("daily.learn.streakAria", { n: streak })}
      style={styles.streak}
    >
      <PixelFlame card={wide ? WIDE_FLAME : undefined} />
      <Text
        style={[
          styles.streakNumber,
          fit < 1 && { fontSize: STREAK.font * fit, letterSpacing: 2 * fit },
        ]}
      >
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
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
    fontSize: STREAK.font,
    letterSpacing: 2,
    color: colors.board,
  },
});
