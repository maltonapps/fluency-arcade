import { CROSS_ROWS, TICK_ROWS } from "@fluency-arcade/core/config/pixelArt";
import {
  langText,
  mainMeaning,
  targetText,
} from "@fluency-arcade/core/game/types";
import type { PackShell, WordItem } from "@fluency-arcade/core/packs/types";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelArt } from "@/components/ui/PixelArt";
import { wideLesson } from "@/features/script/lessonStyles";
import { pickFont } from "@/lib/pickFont";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, pixelShadow } from "@/theme/theme";

import { wideColumn } from "./lessonLayout";

/** The gap between two of a desktop's tiles. */
export const DONE_GAP = 10;
/** The room its shadow takes at the row's end. */
export const DONE_SHADOW = 4;
/** A word's type sizes in its tile, smaller only where a long one would break inside. */
const WORD = { most: 22, least: 13, height: 2 * 22 * 1.2 } as const;

/** A desktop word's type size, so its longest part keeps one line in its tile, a fifth of the board. */
function useWideWord(text: string) {
  const wide = useWide();

  if (!wide) {
    return null;
  }

  const row =
    wideColumn(wide).width -
    2 * (BORDER + wideLesson.panel.paddingHorizontal) -
    DONE_SHADOW;
  const width =
    (row - 4 * DONE_GAP) / 5 - 2 * (BORDER + wideStyles.row.paddingHorizontal);

  return pickFont([text], { ...WORD, width, fontScale: 1 });
}

/** One of the lesson's words: the word, its main meaning, and its tick or cross at the end. */
export function DoneWord({
  pack,
  word,
  missed,
}: {
  pack: PackShell;
  word: WordItem;
  missed: boolean;
}) {
  const t = useTranslations();
  const { target, base } = pack.meta;
  const font = useWideWord(word.target);
  const wide = font !== null;

  return (
    <View style={[styles.row, wide && wideStyles.row]}>
      <View style={[styles.text, wide && wideStyles.text]}>
        <LangText
          t={targetText(target, word)}
          style={[styles.word, wide && [wideStyles.word, { fontSize: font }]]}
        />
        <LangText
          t={langText(base, mainMeaning(word))}
          style={[styles.meaning, wide && wideStyles.meaning]}
        />
      </View>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={t(
          missed ? "lessons.markMissed" : "lessons.markRight",
          { word: word.target },
        )}
        style={wide && wideStyles.mark}
      >
        <PixelArt
          rows={missed ? CROSS_ROWS : TICK_ROWS}
          px={2}
          color={missed ? colors.wrongInk : colors.playerInk}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 44,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: colors.white,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4),
  },
  // The meaning beside the word, or under it where the two don't fit.
  text: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 10,
    rowGap: 2,
  },
  word: { fontSize: 19, color: colors.ink },
  meaning: { fontSize: 14, color: colors.muted },
});

/** A word's tile on a desktop: its mark in the corner, over the word and its meaning. */
const wideStyles = StyleSheet.create({
  row: {
    flex: 1,
    justifyContent: "center",
    minHeight: 112,
    paddingTop: 22,
    paddingBottom: 10,
    paddingHorizontal: 6,
  },
  text: { flexDirection: "column", flexWrap: "nowrap", rowGap: 4 },
  word: { textAlign: "center" },
  meaning: { textAlign: "center" },
  mark: { position: "absolute", top: 5, right: 5 },
});
