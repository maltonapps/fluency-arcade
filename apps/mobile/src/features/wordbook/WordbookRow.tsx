import { labelMeta } from "@fluency-arcade/core/features/wordbook/labelText";
import type { GroupedEntry } from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  langText,
  mainMeaning,
  targetText,
} from "@fluency-arcade/core/game/types";
import { findItem } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQueryClient } from "@tanstack/react-query";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelArt } from "@/components/ui/PixelArt";
import { colors, fonts } from "@/theme/theme";

import { WordbookDetails } from "./WordbookDetails";
import { wordStatsQuery } from "./wordbookQueries";

/** The 7 × 4 chevron of a row and a group's header, the web's: down while shut, up while open. */
export const DOWN_ROWS = ["1000001", "0100010", "0010100", "0001000"] as const;
export const UP_ROWS = ["0001000", "0010100", "0100010", "1000001"] as const;

const TONE_INK = { good: colors.goodInk, bad: colors.badInk } as const;

/**
 * One item of a label's group: its words and its label's stat. Tapping
 * opens its word card; pressing down already asks for its stats, so most
 * opens show them at once. An open row's stat moves under its words, as one
 * line, as on the web's phone layout.
 */
export function WordbookRow({
  pack,
  entry,
  at,
  open,
  onToggle,
}: {
  pack: LanguagePack;
  entry: GroupedEntry;
  /** When the labels were worked out, for the comes-back line. */
  at: Date;
  open: boolean;
  onToggle: () => void;
}) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const item = findItem(pack, entry.itemId);

  if (!item) {
    return null;
  }

  const { target, base } = pack.meta;
  const baseWord = mainMeaning(item);
  const meta = labelMeta(entry.label, entry, t);
  // Pressing down asks for the stats before the tap opens the row.
  const prefetch = async () => {
    try {
      await queryClient.query(wordStatsQuery(pack.meta.id, entry.itemId));
    } catch {
      // Nothing to show yet: opening the row asks again and shows the failure.
    }
  };

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        aria-expanded={open}
        onPressIn={() => {
          void prefetch();
        }}
        onPress={onToggle}
        style={[styles.head, open && styles.headOpen]}
      >
        <View style={styles.wordsAndLine}>
          <View style={[styles.words, open && styles.wordsOpen]}>
            <LangText
              t={targetText(target, item)}
              style={[styles.target, open && styles.targetOpen]}
            />
            <LangText
              t={langText(base, baseWord)}
              numberOfLines={open ? 2 : 1}
              style={styles.base}
            />
          </View>
          {open && <RowMeta {...meta} line />}
        </View>
        {!open && <RowMeta {...meta} />}
        <View style={[styles.chevron, open && styles.chevronOpen]}>
          <PixelArt
            rows={open ? UP_ROWS : DOWN_ROWS}
            px={2}
            color={open ? colors.board : colors.ink}
          />
        </View>
      </Pressable>
      {open && <WordbookDetails pack={pack} entry={entry} at={at} />}
    </View>
  );
}

/** The row's label stat and the line under it, or, as one line under an open row's words, both. */
function RowMeta({
  main,
  sub,
  tone,
  line = false,
}: ReturnType<typeof labelMeta> & { line?: boolean }) {
  const ink = tone && { color: TONE_INK[tone] };

  return line ? (
    <Text style={styles.metaLine}>
      <Text style={[styles.metaLineMain, ink]}>{main}</Text>
      {` · ${sub}`}
    </Text>
  ) : (
    <View style={styles.meta}>
      <Text style={[styles.metaMain, ink]}>{main}</Text>
      <Text style={styles.metaSub}>{sub}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.board,
  },
  headOpen: { backgroundColor: colors.track },
  wordsAndLine: { flex: 1, gap: 4, minWidth: 0 },
  // Shut, the meaning sits beside the word, or drops under it when the two
  // don't fit side by side, as on the web; a word wider than the row wraps.
  words: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    rowGap: 2,
    columnGap: 12,
    minWidth: 0,
  },
  // Open, the word stacks over its meaning (two lines at most), as on round 55's app board.
  wordsOpen: {
    flexDirection: "column",
    flexWrap: "nowrap",
    alignItems: "flex-start",
    rowGap: 4,
  },
  target: { flexShrink: 1, fontSize: 20, color: colors.ink },
  targetOpen: { fontSize: 24 },
  base: { flexShrink: 1, fontSize: 15, color: colors.softInk },
  meta: { alignItems: "flex-end", gap: 4 },
  metaMain: { fontFamily: fonts.pixelBold, fontSize: 16, color: colors.ink },
  metaLine: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.muted,
  },
  metaLineMain: { fontFamily: fonts.pixelBold },
  metaSub: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.muted,
  },
  chevron: {
    alignItems: "center",
    justifyContent: "center",
    width: 28,
    height: 28,
    backgroundColor: colors.track,
  },
  chevronOpen: { backgroundColor: colors.ink },
});
