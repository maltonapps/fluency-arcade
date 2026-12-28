import { Animated, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { keyframes } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { BORDER, colors, fonts } from "@/theme/theme";

/** The web's game over `blink`: 900 ms on a loop, full until 60% and faint from 61%. */
const BLINK = { ms: 900, ...keyframes([0, 0.6, 0.61, 1]) };
const BLINK_OPACITY = [1, 1, 0.25, 0.25];

/** Game over's score, with a tag (a practice duel's PRACTICE), a verdict (Avalanche run's CAUGHT, in red) and NEW BEST, blinking, for an account that beat its best beside it. */
export function ScoreRow({
  score,
  tag,
  verdict,
  newBest,
  start = false,
}: {
  score: string;
  tag?: string;
  verdict?: string;
  /** Null while its save is on its way: NEW BEST's room is kept, unseen. */
  newBest: boolean | null;
  /** Set from the left, in a desktop's row, rather than centred. */
  start?: boolean;
}) {
  const t = useTranslations();

  return (
    <View style={[styles.row, start && styles.start]}>
      <Text style={styles.score}>{score}</Text>
      {tag != null && <Text style={styles.tag}>{tag}</Text>}
      {verdict != null && <Text style={styles.verdict}>{verdict}</Text>}
      {newBest === null && (
        <Text aria-hidden style={[styles.newBest, styles.untold]}>
          {t("newBest")}
        </Text>
      )}
      {newBest && <NewBest label={t("newBest")} />}
    </View>
  );
}

/** NEW BEST, blinking; steady with Reduce Motion. */
function NewBest({ label }: { label: string }) {
  const still = useReduceMotion();
  const clock = useSpriteClock({ ms: BLINK.ms, easing: BLINK.easing, still });
  const opacity = clock.interpolate({
    inputRange: BLINK.inputRange,
    outputRange: BLINK_OPACITY,
  });

  return (
    <Animated.Text style={[styles.newBest, { opacity }]}>{label}</Animated.Text>
  );
}

const styles = StyleSheet.create({
  // On a narrow phone NEW BEST wraps onto a line of its own rather than spilling out of the panel.
  row: {
    alignSelf: "stretch",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    columnGap: 10,
    rowGap: 6,
  },
  start: { justifyContent: "flex-start" },
  score: {
    fontFamily: fonts.pixel,
    fontSize: 20,
    color: colors.ink,
    textAlign: "center",
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 1,
    color: colors.ink,
    backgroundColor: colors.line,
  },
  // The web's `.verdict`.
  verdict: {
    paddingTop: 2,
    paddingHorizontal: 10,
    paddingBottom: 4,
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 2,
    color: colors.board,
    backgroundColor: colors.rival,
    borderWidth: BORDER,
    borderColor: colors.night,
  },
  newBest: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 1,
    color: colors.ink,
    backgroundColor: colors.accent,
  },
  untold: { opacity: 0 },
});
