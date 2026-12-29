import { WORDBIES } from "@fluency-arcade/core/config/game";
import { type ComponentProps, useEffect, useState } from "react";
import { Animated, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { useBoardStyles } from "@/features/duel/boardStyles";
import { pixelWidth } from "@/lib/pickFont";
import { stepRange } from "@/lib/pixelSteps";
import { useAnnounce } from "@/lib/useAnnounce";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts } from "@/theme/theme";

/** The shake after a wrong answer, a jump every 60 ms: the web's (`wordbies.module.css`). */
const SHAKE = [-8, 8, -6, 4, 0];

/** The input's shake for each wrong answer `wrongKey` counts; none with reduced motion. */
export function useShake(wrongKey: number, still: boolean) {
  const [shake] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (wrongKey === 0 || still) {
      return;
    }

    const run = Animated.sequence(
      SHAKE.map((toValue) =>
        Animated.timing(shake, {
          toValue,
          delay: 60,
          duration: 0,
          useNativeDriver: true,
        }),
      ),
    );

    run.start();

    return () => run.stop();
  }, [shake, wrongKey, still]);

  return shake;
}

/** The wrong answer struck over the input while the stun locks it (round 68), whole however long; the field under it already takes the next one. */
export function StruckAnswer({
  t,
}: Pick<ComponentProps<typeof LangText>, "t">) {
  const board = useBoardStyles();

  return (
    <View pointerEvents="none" aria-hidden style={styles.struckBox}>
      <LangText
        t={t}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.struck, board && { fontSize: board.input.fontSize }]}
      />
    </View>
  );
}

/** The stun draining away under the input; mounted for each wrong answer, gone once the stun is over. */
export function LockBar({ still }: { still: boolean }) {
  const [drain] = useState(() => new Animated.Value(0));
  const [over, setOver] = useState(false);

  useEffect(() => {
    const run = Animated.timing(drain, {
      toValue: 1,
      duration: WORDBIES.stunMs,
      useNativeDriver: true,
    });

    run.start(({ finished }) => {
      if (finished) {
        setOver(true);
      }
    });

    return () => run.stop();
  }, [drain]);

  if (over) {
    return null;
  }

  const scaleX = drain.interpolate(stepRange(5, 1, 0));

  return (
    <Animated.View
      style={[styles.lockBar, !still && { transform: [{ scaleX }] }]}
    />
  );
}

/** LOCKED beside a desktop's answer row, and the gap between them. */
const BESIDE = { fontSize: 16, letterSpacing: 2, gap: 12 };

/** A desktop's answer row with LOCKED beside it. */
export const besideLocked: ViewStyle = {
  flexDirection: "row",
  alignItems: "center",
  gap: BESIDE.gap,
};

/** The width `locked`, the word, takes of that row. */
export const lockedRoom = (locked: string) =>
  pixelWidth(locked, BESIDE.fontSize, BESIDE.letterSpacing) + BESIDE.gap;

/**
 * LOCKED as a tag over the answer row's top edge while a wrong answer's stun
 * lasts, so it never takes the box's width (round 66, `Ar66AModesPhone`, as
 * the web's under 600px); on a desktop it is beside the row. Mounted for
 * each.
 */
export function Locked() {
  const t = useTranslations();
  const wide = useWide() !== null;
  const [over, setOver] = useState(false);

  useAnnounce(t("wordbies.locked"));

  useEffect(() => {
    const id = setTimeout(() => setOver(true), WORDBIES.stunMs);

    return () => clearTimeout(id);
  }, []);

  // Its room is kept once it has shown, so the answers beside it don't move back.
  if (wide) {
    return (
      <Text aria-hidden={over} style={[styles.beside, over && styles.unseen]}>
        {t("wordbies.locked")}
      </Text>
    );
  }

  return over ? null : (
    <View style={styles.lockedRow} pointerEvents="none">
      <Text style={styles.locked}>{t("wordbies.locked")}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // Inside the input's edges, its text in the input's place (`WordbiesInput`).
  struckBox: {
    position: "absolute",
    inset: BORDER,
    justifyContent: "center",
    paddingHorizontal: 14,
    backgroundColor: colors.wrongPale,
  },
  struck: {
    fontSize: 20,
    color: colors.wrongInk,
    textDecorationLine: "line-through",
  },
  // The stun draining away under the input, from its left edge.
  lockBar: {
    position: "absolute",
    right: BORDER,
    bottom: BORDER,
    left: BORDER,
    height: 6,
    backgroundColor: colors.rivalInk,
    transformOrigin: "left",
  },
  // Centred over the row's top edge, above the box's border.
  lockedRow: {
    position: "absolute",
    top: -14,
    right: 0,
    left: 0,
    zIndex: 3,
    alignItems: "center",
  },
  beside: {
    fontFamily: fonts.pixelBold,
    fontSize: BESIDE.fontSize,
    letterSpacing: BESIDE.letterSpacing,
    color: colors.wrongInk,
  },
  unseen: { opacity: 0 },
  locked: {
    paddingHorizontal: 10,
    paddingVertical: 2,
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    letterSpacing: 2,
    color: colors.wrongInk,
    backgroundColor: colors.wrongPale,
    borderWidth: BORDER,
    borderColor: colors.wrongInk,
  },
});
