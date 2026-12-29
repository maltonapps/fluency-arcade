import {
  chartMark,
  type ScriptLessonState,
} from "@fluency-arcade/core/features/script/scriptLesson";
import type {
  LanguageInfo,
  ScriptLetter,
} from "@fluency-arcade/core/packs/types";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { useLevelWide } from "@/features/level-check/levelStyles";
import { colors, pixelShadow } from "@/theme/theme";

import { WIDE_PANEL } from "./lessonStyles";

/** The end's chart: ten letters to a row, at the web's phone sizes. */
const FULL_COLUMNS = 10;
const FULL_GAP = 6;
const FULL_BORDER = 3;
/** The end's letter size, the web's phone size, at most, and its desktop size. */
const FULL_LETTER = 16;
const WIDE_LETTER = 22;

/**
 * The whole chart over the lesson (option D, the web's `ChartStrip`):
 * finished groups' letters in teal, this group's lit with a gold edge,
 * later ones faint. `full` is the end's bigger chart, ten to a row filling
 * its width, every letter teal.
 */
export function ChartStrip({
  letters,
  state,
  language,
  full = false,
}: {
  letters: readonly ScriptLetter[];
  state: ScriptLessonState;
  language: LanguageInfo;
  full?: boolean;
}) {
  const t = useTranslations();
  const level = useLevelWide();
  const wide = level !== null;
  // The full chart's width, measured, so ten cells and their gaps fill it.
  const [width, setWidth] = useState(0);
  // Rounded down: a cell a fraction too wide would wrap the tenth onto the next row.
  const fullCell = Math.floor(
    (width - (FULL_COLUMNS - 1) * FULL_GAP) / FULL_COLUMNS,
  );
  /*
   * The letter's line box is the cell's inside, and its size fits in it: a
   * CJK line box is taller than its font size, so on a 320dp phone (cells 18
   * wide) a kana's foot went under the border (#1052). At least 1 before the
   * first layout, when the width is still 0.
   */
  const fullInside = Math.max(1, fullCell - 2 * FULL_BORDER);
  const fullLetter = Math.max(
    1,
    Math.min(wide ? WIDE_LETTER : FULL_LETTER, fullInside - 2),
  );
  const done = letters.filter((l) => chartMark(state, l.group) === "done");

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t("script.chart", {
        done: done.length,
        total: letters.length,
      })}
      onLayout={full ? (e) => setWidth(e.nativeEvent.layout.width) : undefined}
      style={
        full
          ? styles.chart
          : [
              styles.strip,
              // The step doesn't multiply the website's gap.
              level && { maxWidth: WIDE_PANEL, gap: 4 / level.s },
            ]
      }
    >
      {letters.map((l) => {
        const mark = chartMark(state, l.group);

        return (
          <View
            key={l.letter}
            style={[
              styles.cell,
              full && [styles.fullCell, { width: fullCell }],
              mark === "done" && styles.cellDone,
              mark === "now" && styles.cellNow,
            ]}
          >
            <LangText
              t={{ text: l.letter, lang: language.code, dir: language.dir }}
              style={[
                styles.letter,
                full && [
                  styles.fullLetter,
                  { fontSize: fullLetter, lineHeight: fullInside },
                ],
                mark !== "later" && styles.letterLit,
              ]}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 4,
  },
  chart: {
    alignSelf: "stretch",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: FULL_GAP,
  },
  cell: {
    alignItems: "center",
    justifyContent: "center",
    width: 26,
    aspectRatio: 1,
    borderWidth: 2,
    borderColor: colors.line,
  },
  fullCell: { borderWidth: FULL_BORDER },
  cellDone: {
    backgroundColor: colors.playerPale,
    borderColor: colors.playerInk,
  },
  cellNow: {
    backgroundColor: colors.board,
    borderColor: colors.ink,
    boxShadow: pixelShadow(3, colors.accent),
  },
  letter: { fontSize: 14, color: colors.line },
  fullLetter: { includeFontPadding: false, textAlignVertical: "center" },
  letterLit: { color: colors.ink },
});
