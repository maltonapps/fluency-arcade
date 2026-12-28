import type { Outcome, Round } from "@fluency-arcade/core/game/types";
import { type ReactNode, useState } from "react";
import {
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
  type TextStyle,
  View,
} from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { BORDER, colors } from "@/theme/theme";

import { firstFit } from "./answerRoom";
import { UndoIcon } from "./UndoIcon";

/** The sentence box's type sizes, one line at the first, else two (the web's 20, 17 and 14px on a phone). */
const BOX_FONTS = [20, 17, 14];

/** A line's height over its type size. */
const LINE = 1.15;

/** Heights reported by `count` unseen copies, each through its `onLayout(i)`, and whether all have. */
export function useFits(count: number) {
  const [heights, setHeights] = useState<readonly (number | undefined)[]>(() =>
    Array.from({ length: count }, () => undefined),
  );

  return {
    heights,
    measured: !heights.includes(undefined),
    onLayout: (i: number) => (event: LayoutChangeEvent) => {
      const next = event.nativeEvent.layout.height;

      setHeights((all) =>
        all[i] === next ? all : all.map((h, j) => (j === i ? next : h)),
      );
    },
  };
}

/** Copies laid out over the part, unseen and out of reach, to measure. */
export function Unseen({ children }: { children: ReactNode }) {
  return (
    <View pointerEvents="none" aria-hidden style={styles.unseen}>
      {children}
    </View>
  );
}

/**
 * The sentence built so far, at one height: one line at its largest size,
 * else two, shrinking only as far as the whole sentence needs, so placing a
 * tile never changes it. Teal when right, pink and struck through when
 * missed, and left grey when late, as it was never sent. UNDO, which takes
 * the last word back, sits in its end, its edges on the box's.
 */
export function DanceBox({
  round,
  text,
  outcome,
  waiting,
  canUndo,
  onUndo,
}: {
  round: Round;
  text: string;
  outcome: Outcome | null;
  waiting: boolean;
  canUndo: boolean;
  onUndo: () => void;
}) {
  const t = useTranslations();
  const { height, tap } = useAnswerSizes();
  const fits = useFits(BOX_FONTS.length);
  const { code, dir } = round.answerLang;
  const late = outcome?.reason === "timeout";
  const right = outcome?.loser === "rival";
  const ink: TextStyle | null | false =
    outcome &&
    (right ? styles.rightInk : late ? styles.lateInk : styles.struck);
  const sized = (font: number) => ({
    fontSize: font,
    lineHeight: Math.round(font * LINE),
  });
  // Clear of UNDO, which covers the box's end up to its edge.
  const inside = { paddingEnd: tap - BORDER + 8 };
  const font = BOX_FONTS[firstFit(fits.heights, height - 2 * BORDER)];

  return (
    <View>
      <View
        accessible
        accessibilityLabel={t("listening.builtLabel")}
        accessibilityValue={{ text }}
        style={[
          styles.box,
          inside,
          { height },
          outcome && (right ? styles.boxRight : styles.boxMissed),
        ]}
      >
        {!waiting && (
          // The whole sentence at each size, unseen, so the box keeps one size from the round's start.
          <Unseen>
            {BOX_FONTS.map((size, i) => (
              <View
                key={size}
                onLayout={fits.onLayout(i)}
                style={[styles.inside, inside]}
              >
                <LangText
                  t={{ text: round.reveal.text, lang: code, dir }}
                  style={[styles.built, sized(size)]}
                />
              </View>
            ))}
          </Unseen>
        )}
        <LangText
          // Mounted afresh as the round ends: Android doesn't add the strike to a text already drawn.
          key={outcome ? "over" : "live"}
          t={{ text, lang: code, dir }}
          numberOfLines={2}
          style={[
            styles.built,
            sized(font),
            ink,
            !waiting && !fits.measured && styles.unmeasured,
          ]}
        />
      </View>
      <UndoButton waiting={waiting} canUndo={canUndo} onUndo={onUndo} />
    </View>
  );
}

/** UNDO: an icon in the box's end, greyed while there is nothing to take back. */
function UndoButton({
  waiting,
  canUndo,
  onUndo,
}: {
  waiting: boolean;
  canUndo: boolean;
  onUndo: () => void;
}) {
  const t = useTranslations();
  const { tap, slop } = useAnswerSizes();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("listening.undoAria")}
      aria-disabled={!canUndo}
      disabled={!canUndo}
      onPress={onUndo}
      // As tall as the box; wider into it, as its other sides are the box's edges.
      hitSlop={{ left: 2 * slop }}
      // Before the first round the whole strip is faded already.
      style={[
        styles.undo,
        { width: tap },
        !waiting && !canUndo && styles.undoOff,
      ]}
    >
      <UndoIcon px={2} color={colors.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  inside: { paddingStart: 10 },
  box: {
    justifyContent: "center",
    paddingStart: 10,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    overflow: "hidden",
  },
  boxRight: {
    backgroundColor: colors.playerPale,
    borderColor: colors.playerInk,
  },
  boxMissed: {
    backgroundColor: colors.wrongPale,
    borderColor: colors.wrongInk,
  },
  unseen: {
    position: "absolute",
    top: 0,
    right: 0,
    left: 0,
    opacity: 0,
  },
  built: { color: colors.ink },
  rightInk: { color: colors.playerInk },
  struck: { color: colors.wrongInk, textDecorationLine: "line-through" },
  lateInk: { color: colors.muted },
  // In the box's end, its edges on the box's.
  undo: {
    position: "absolute",
    top: 0,
    bottom: 0,
    end: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
  },
  undoOff: { opacity: 0.45 },
  // Until the copies are laid out, so the first frame is already the fitted size.
  unmeasured: { opacity: 0 },
});
