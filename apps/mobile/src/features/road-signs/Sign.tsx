import type { LangText as LangTextValue } from "@fluency-arcade/core/game/types";
import type { ReactNode } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { LangText } from "@/components/LangText";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useScreenSize } from "@/lib/useScreenSize";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { colors, pixelShadow } from "@/theme/theme";

import { FROM_BOTTOM, SIGN, signFont, signRide } from "./roadLayout";

/** A word's line height on its sign, over its type size (the web's). */
const LINE = 1.15;

/** A reading's type size under the word. */
const READING = 16;

/** The post's bands from the board down: grey, then red and white, each two art pixels but the last. */
const POST = [
  { color: colors.muted, height: 2 },
  { color: colors.rival, height: 2 },
  { color: colors.board, height: 2 },
  { color: colors.rival, height: 2 },
  { color: colors.muted, height: 4 },
] as const;

/** A sign's board on its post: white, with a gold edge inside its ink one for HARD's `second`. */
function Board({
  art,
  second = false,
  children,
}: {
  art: number;
  second?: boolean;
  children?: ReactNode;
}) {
  return (
    <>
      <View style={[styles.board, { minWidth: 30 * art }]}>
        {second && <View style={styles.second} />}
        {children}
      </View>
      <View style={[styles.post, { width: 3 * art, borderWidth: art }]}>
        {/* Index keys: the bands never change. */}
        {POST.map(({ color, height }, i) => (
          <View
            key={i}
            style={{ height: height * art, backgroundColor: color }}
          />
        ))}
      </View>
    </>
  );
}

/** Before GO: a blank sign waits at the scene's right edge. */
export function BlankSign({ art }: { art: number }) {
  return (
    <View
      style={[styles.sign, { right: 6 * art, bottom: FROM_BOTTOM.sign * art }]}
    >
      <Board art={art} />
    </View>
  );
}

/**
 * A road sign with a round's `word`, its reading under it where it has one
 * (#1318): it rides in, stands for the sign time and is whisked off; with
 * Reduce Motion it appears in place and disappears. The board grows with its
 * word up to the scene's width, and the word shrinks to fit past that.
 * Mounted afresh for each showing.
 */
export function PassingSign({
  word,
  second,
  signMs,
  width,
  height,
  art,
}: {
  word: LangTextValue;
  /** HARD's second sign. */
  second: boolean;
  signMs: number;
  /** The scene's size. */
  width: number;
  height: number;
  art: number;
}) {
  const reduceMotion = useReduceMotion();
  const { fontScale } = useScreenSize();
  const { ms, inputRange, across, shown } = signRide(signMs);
  // With Reduce Motion its clock still runs: it is what takes the sign away.
  const clock = useSpriteClock({ ms, still: false, once: true });
  const reading =
    word.reading == null ? 0 : Math.ceil(READING * LINE * fontScale);
  const font = signFont(word.text, {
    width,
    room: height - FROM_BOTTOM.board * art - reading,
    fontScale,
  });
  const translateX = clock.interpolate({
    inputRange,
    outputRange: across.map((x) => (reduceMotion ? 0 : x * width)),
  });
  const opacity = clock.interpolate({
    inputRange,
    outputRange: reduceMotion ? shown : shown.map(() => 1),
  });

  return (
    <Animated.View
      style={[
        styles.sign,
        styles.passing,
        {
          bottom: FROM_BOTTOM.sign * art,
          opacity,
          transform: [{ translateX }],
        },
      ]}
    >
      <Board art={art} second={second}>
        <LangText
          t={word}
          numberOfLines={word.reading == null ? 1 : 2}
          style={[styles.word, { fontSize: font, lineHeight: font * LINE }]}
          readingStyle={styles.reading}
        />
      </Board>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Planted on the sand, its board clear of Stik's head.
  sign: { position: "absolute", alignItems: "center" },
  passing: { right: 0, left: 0 },
  board: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
    paddingHorizontal: SIGN.padX,
    paddingVertical: SIGN.padY,
    backgroundColor: colors.board,
    borderWidth: SIGN.border,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  second: {
    ...StyleSheet.absoluteFill,
    borderWidth: 4,
    borderColor: colors.accent,
  },
  word: { color: colors.ink, textAlign: "center" },
  reading: { fontSize: READING, lineHeight: READING * LINE },
  post: { borderTopWidth: 0, borderBottomWidth: 0, borderColor: colors.ink },
});
