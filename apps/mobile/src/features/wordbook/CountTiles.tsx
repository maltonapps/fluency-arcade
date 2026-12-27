import type { DueItem } from "@fluency-arcade/core/features/wordbook/dueToday";
import {
  type Label,
  LABELS,
} from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { Pressable, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { useTablet } from "@/lib/useTablet";
import { colors } from "@/theme/theme";

import { LabelCount } from "./LabelCount";
import { LABEL_COLOR } from "./LabelMeter";
import { Practise } from "./Practise";

/** Letters every narrow tile has room for on a 320dp phone; a longer word (APRENDIENDO) takes room from the other two. */
const TILE_LETTERS = 8;

/** What the tiles show once the Wordbook is read. */
export interface Counts {
  pack: LanguagePack;
  /** Every item's label counts, both kinds. */
  counts: Record<Label, number>;
  /** Items coming due tomorrow, following the search and filters. */
  tomorrow: number;
  /** Every DUE item, whatever the search and filters show. */
  due: readonly DueItem[];
  onJump: (label: Label) => void;
}

/** One label's count, pressed to scroll to its group; one with no items has none. DUE's is the count alone, beside PRACTISE in its tile. */
function CountTile({ label, loaded }: { label: Label; loaded: Counts | null }) {
  const t = useTranslations();
  const n = loaded?.counts[label] ?? 0;
  const tomorrow = loaded?.tomorrow ?? 0;
  const isDue = label === "due";
  const tile = [styles.tile, { backgroundColor: LABEL_COLOR[label] }];
  const name = t(`wordbook.labels.${label}`);
  const letters = Math.max(...name.split(" ").map((word) => word.length));
  const style = isDue
    ? styles.dueCount
    : [...tile, { flex: Math.max(TILE_LETTERS, letters) }];
  const inner = (
    <LabelCount
      label={label}
      n={loaded ? n : null}
      tomorrow={isDue ? tomorrow : undefined}
    />
  );

  const count =
    loaded && n > 0 ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          isDue && tomorrow > 0
            ? t("wordbook.progress.dueTomorrowAria", { n, tomorrow })
            : t("wordbook.progress.countAria", {
                n,
                label: name.toLowerCase(),
              })
        }
        onPress={() => loaded.onJump(label)}
        style={({ pressed }) => [style, pressed && styles.pressed]}
      >
        {inner}
      </Pressable>
    ) : (
      <View
        accessible
        accessibilityLabel={loaded ? `${name} ${n}` : name}
        style={style}
      >
        {inner}
      </View>
    );

  return isDue ? (
    <View style={[...tile, styles.due]}>
      {count}
      <Practise loaded={loaded} />
    </View>
  ) : (
    count
  );
}

/**
 * PROGRESS's counts (round 79, option A), in the list's order: DUE's tile
 * across the board with PRACTISE beside its count, the other three in a row
 * under it; all four in one row on a tablet. `loaded` null is the skeleton.
 */
export function CountTiles({ loaded }: { loaded: Counts | null }) {
  const tablet = useTablet();
  const [due, ...rest] = LABELS.map((label) => (
    <CountTile key={label} label={label} loaded={loaded} />
  ));

  return (
    <View style={[styles.counts, tablet && styles.oneRow]}>
      <View style={tablet && styles.dueWide}>{due}</View>
      <View style={[styles.row, tablet && styles.rowWide]}>{rest}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  counts: { gap: 8 },
  oneRow: { flexDirection: "row" },
  // DUE's tile is 1.9 of the others' widths (the web's `.counts`).
  dueWide: { flex: 1.9 },
  row: { flexDirection: "row", gap: 8 },
  rowWide: { flex: 3 },
  tile: {
    gap: 6,
    minWidth: 0,
    paddingHorizontal: 5,
    paddingTop: 6,
    paddingBottom: 8,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  due: {
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingLeft: 8,
    paddingRight: 16,
  },
  dueCount: { flex: 1, gap: 6, minWidth: 0 },
  // Pressed in, as a button.
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
});
