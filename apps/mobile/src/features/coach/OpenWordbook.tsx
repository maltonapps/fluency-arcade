import { COACH } from "@fluency-arcade/core/config/game";
import {
  charMs,
  type CoachPhase,
} from "@fluency-arcade/core/features/coach/coachPhase";
import { useFocusEffect, useRouter } from "expo-router";
import {
  Animated,
  StyleSheet,
  useWindowDimensions,
  type ViewStyle,
} from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { BookArt } from "@/features/wordbook/BookArt";
import { isNarrow } from "@/lib/narrowText";
import { keyframes } from "@/lib/pixelSteps";
import { SLOP_44, SLOP_44_ROOM } from "@/lib/tapSlop";
import { useInFlight } from "@/lib/useInFlight";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { useTablet } from "@/lib/useTablet";
import { colors } from "@/theme/theme";

/** The web's `coachRise`: up 6 points into place, in 3 steps. */
const RISE = keyframes([0, 1], 3);

/**
 * OPEN WORDBOOK in Stik's game over tip, as the web's on a phone: the book
 * and a compact label in a lilac frame. Laid out from the start, so nothing
 * moves, it fades up once the tip's `chars` characters have typed in, and
 * can't be pressed or read out before the whole tip shows.
 */
export function OpenWordbook({
  phase,
  chars,
  style,
}: {
  phase: CoachPhase;
  chars: number;
  /** Its place in the tip. */
  style: ViewStyle;
}) {
  const t = useTranslations();
  const router = useRouter();
  const tablet = useTablet();
  const { width, fontScale } = useWindowDimensions();
  // One push a press: a double tap would open the Wordbook twice.
  const opening = useInFlight<true>();
  const done = phase === "done";
  const clock = useSpriteClock({
    ms: COACH.buttonMs,
    delayMs: chars * charMs(chars) + COACH.buttonDelayMs,
    easing: RISE.easing,
    still: phase !== "typing",
    once: true,
    rest: done ? "end" : "start",
  });

  // Back on game over, it opens the Wordbook again.
  useFocusEffect(opening.stop);

  return (
    <Animated.View
      pointerEvents={done ? "auto" : "none"}
      accessibilityElementsHidden={!done}
      importantForAccessibility={done ? "auto" : "no-hide-descendants"}
      style={[
        style,
        SLOP_44_ROOM,
        {
          opacity: clock,
          transform: [
            {
              translateY: clock.interpolate({
                inputRange: RISE.inputRange,
                outputRange: [6, 0],
              }),
            },
          ],
        },
      ]}
    >
      <PixelButton
        variant="quiet"
        label={t("wordbook.gameOverLink")}
        icon={<BookArt px={3} color={colors.muted} />}
        hitSlop={SLOP_44}
        onPress={() => {
          if (opening.start(true)) {
            router.push("/wordbook");
          }
        }}
        style={[
          styles.button,
          tablet && styles.tabletButton,
          // German's VOKABELHEFT is too wide beside the book there: the label goes under it.
          isNarrow(width, fontScale) && styles.stacked,
        ]}
        labelStyle={[styles.label, tablet && styles.tabletLabel]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: { paddingHorizontal: 12, paddingVertical: 4 },
  tabletButton: { paddingHorizontal: 16 },
  stacked: { flexWrap: "wrap", rowGap: 4 },
  label: {
    flexShrink: 1,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.ink,
    textAlign: "center",
  },
  tabletLabel: { fontSize: 16 },
});
