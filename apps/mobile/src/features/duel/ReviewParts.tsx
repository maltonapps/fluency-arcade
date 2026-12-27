import {
  CLOCK_ROWS,
  CROSS_ROWS,
  TICK_ROWS,
} from "@fluency-arcade/core/config/pixelArt";
import type { Miss } from "@fluency-arcade/core/game/types";
import { type ReactNode, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelArt } from "@/components/ui/PixelArt";
import { colors, fonts } from "@/theme/theme";

/** The marks are 7 art pixels square, 2 points each. */
const ICON_PX = 2;
const ICON = 7 * ICON_PX;

/** A miss line's height. */
const LINE = 28;

/** A line's marks: the right answer's tick, what was answered's cross, TOO SLOW's clock. */
const MARKS = {
  tick: { rows: TICK_ROWS, color: colors.playerInk },
  cross: { rows: CROSS_ROWS, color: colors.wrongInk },
  clock: { rows: CLOCK_ROWS, color: colors.muted },
} as const;

/** A fold's marks: closed, pointing at the heading, and open, pointing down. */
const FOLD_CLOSED = ["100", "110", "111", "110", "100"] as const;
const FOLD_OPEN = ["11111", "01110", "00100"] as const;

/** A game over list's heading (TO REVIEW, NO TICKET · 3). */
export function ReviewHeading({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" style={[styles.heading, styles.over]}>
      {children}
    </Text>
  );
}

/** A second list under the first (KNOCKED OUT, SERVED), folded until the player opens it. */
export function ReviewFold({
  heading,
  children,
}: {
  heading: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={styles.fold}
      >
        <PixelArt
          rows={open ? FOLD_OPEN : FOLD_CLOSED}
          px={2}
          color={colors.playerInk}
        />
        <Text style={styles.heading}>{heading}</Text>
      </Pressable>
      {open && children}
    </>
  );
}

/** One line of a review row: its mark, centred on the first line of the text beside it, which is `lineHeight` tall. */
export function MarkLine({
  mark,
  lineHeight,
  children,
}: {
  mark: keyof typeof MARKS;
  lineHeight: number;
  children: ReactNode;
}) {
  const { rows, color } = MARKS[mark];

  return (
    <View style={styles.line}>
      <View style={{ paddingTop: (lineHeight - ICON) / 2 }}>
        <PixelArt rows={rows} px={ICON_PX} color={color} />
      </View>
      {children}
    </View>
  );
}

/** Under the accepted answer: what the player answered, struck (round 68), or TOO SLOW. */
export function MissLine({ miss }: { miss: Miss }) {
  const t = useTranslations();
  const { reason, given, round } = miss;

  if (reason === "timeout") {
    return (
      <MarkLine mark="clock" lineHeight={LINE}>
        <Text style={styles.slow}>{t("tooSlowShort")}</Text>
      </MarkLine>
    );
  }

  return given ? (
    <MarkLine mark="cross" lineHeight={LINE}>
      <LangText
        t={{
          text: given,
          lang: round.answerLang.code,
          dir: round.answerLang.dir,
        }}
        accessibilityLabel={`${t("youAnswered")} ${given}`}
        style={styles.given}
      />
    </MarkLine>
  ) : null;
}

const styles = StyleSheet.create({
  heading: {
    flexShrink: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    letterSpacing: 2,
    color: colors.muted,
  },
  over: { marginBottom: 4 },
  fold: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 48,
    marginTop: 14,
  },
  line: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  given: {
    flex: 1,
    fontSize: 21,
    lineHeight: LINE,
    color: colors.wrongInk,
    textDecorationLine: "line-through",
  },
  slow: {
    flex: 1,
    fontFamily: fonts.pixel,
    fontSize: 17,
    lineHeight: LINE,
    letterSpacing: 1,
    color: colors.muted,
  },
});
