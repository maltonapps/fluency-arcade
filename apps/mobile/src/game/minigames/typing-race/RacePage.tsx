import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { useWide } from "@/lib/WideScreen";
import { colors } from "@/theme/theme";

/** The lines of text on show; finished lines scroll away above them. Above the keyboard the scene gives way first, then the text down to `MIN_LINES`. */
const LINES = 4;
const MIN_LINES = 2;

/** The text's size: sentences (#1218), with more to fit on a line than single words had. */
const TEXT_SIZE = { fontSize: 23, lineHeight: 38, wordGap: 8 };

/** The text's size on this screen: a desktop's is the website's (`race.module.css`). */
export function useTextSize() {
  const wide = useWide();

  if (!wide) {
    return TEXT_SIZE;
  }

  const fontSize = (wide.upright ? 26 : 27) * wide.s;

  return { fontSize, lineHeight: 1.6 * fontSize, wordGap: 0.5 * fontSize };
}

/** The page's room round the text and the text's widest, on a desktop: two lines, as on the website. */
function useWidePage() {
  const wide = useWide();

  if (!wide) {
    return null;
  }

  const { s, upright } = wide;

  return {
    lines: 2,
    page: {
      paddingVertical: (upright ? 28 : 20) * s,
      paddingHorizontal: (upright ? 38 : 46) * s,
    },
    box: {
      width: "100%",
      maxWidth: (upright ? 608 : 750) * s,
      alignSelf: "center",
    },
  } as const;
}

/**
 * The page under the scene: the text's box (`box`: the text, the countdown
 * in its place, or the ready screen's grey blocks), the same height in
 * each, so nothing moves on START or GO; then `children` (the hint's line).
 */
export function RacePage({
  box,
  label,
  children,
}: {
  box: ReactNode;
  label?: string;
  children?: ReactNode;
}) {
  const { lineHeight } = useTextSize();
  const wide = useWidePage();

  return (
    <View
      role={label ? "group" : undefined}
      accessibilityLabel={label}
      style={[styles.page, wide?.page]}
    >
      <View
        style={[
          styles.box,
          wide?.box,
          {
            height: (wide?.lines ?? LINES) * lineHeight,
            minHeight: MIN_LINES * lineHeight,
          },
        ]}
      >
        {box}
      </View>
      {children}
    </View>
  );
}

/** The widths of the grey word blocks, in characters: a run's text before START, unreadable (round 64 way 1, ghost controls). */
const GHOST_WORDS = [
  7, 2, 10, 2, 7, 6, 2, 3, 2, 5, 2, 4, 11, 2, 6, 3, 8, 2, 5, 9, 4, 6, 2, 7,
];

/**
 * Where the run's text goes before START (the web's `RaceGhost`): grey
 * word-shaped blocks, so nothing moves on START but no one can read the
 * text ahead. The hint's empty line is kept under them.
 */
export function RaceGhost() {
  const { fontSize, lineHeight } = useTextSize();
  const wide = useWide();

  return (
    <RacePage
      box={
        <View aria-hidden style={[styles.ghost, { columnGap: fontSize / 2 }]}>
          {GHOST_WORDS.map((n, i) => (
            <View
              key={i}
              style={{
                width: n * fontSize * 0.45,
                height: fontSize * 0.6,
                marginVertical: (lineHeight - fontSize * 0.6) / 2,
                backgroundColor: colors.line,
              }}
            />
          ))}
        </View>
      }
    >
      {!wide && <View style={styles.hint} />}
    </RacePage>
  );
}

const styles = StyleSheet.create({
  // Its own height, under the scene, which takes the rest.
  page: {
    flexShrink: 1,
    alignItems: "center",
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 4,
  },
  // Shrinks on a short screen, so the text stays above the keyboard.
  box: {
    flexShrink: 1,
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "center",
  },
  ghost: {
    flex: 1,
    alignSelf: "stretch",
    overflow: "hidden",
    flexDirection: "row",
    flexWrap: "wrap",
    alignContent: "flex-start",
  },
  // The hint's line (`RaceBoard`), kept while empty.
  hint: { minHeight: 20 },
});
