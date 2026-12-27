import type { DueItem } from "@fluency-arcade/core/features/wordbook/dueToday";
import {
  type Label,
  LABELS,
} from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { useTablet } from "@/lib/useTablet";
import { colors, fonts } from "@/theme/theme";

import { LABEL_COLOR, LabelMeter } from "./LabelMeter";
import { Practise } from "./Practise";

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

/** A label's meter and name over its count; a flat block over the number's own line while it loads. */
function LabelCount({
  label,
  loaded,
}: {
  label: Label;
  loaded: Counts | null;
}) {
  const t = useTranslations();
  const isDue = label === "due";

  return (
    <>
      <View style={styles.name}>
        <LabelMeter label={label} size={6} />
        <Text style={[styles.label, !isDue && styles.tightLabel]}>
          {t(`wordbook.labels.${label}`)}
        </Text>
      </View>
      <View style={!loaded && styles.block}>
        <Text style={[styles.n, !loaded && styles.unseen]}>
          {loaded?.counts[label] ?? "00"}
        </Text>
      </View>
      {/* Its line's room is kept with none due tomorrow, so nothing moves. */}
      {isDue && (
        <View style={!loaded && styles.block}>
          <Text style={[styles.tomorrow, !loaded?.tomorrow && styles.unseen]}>
            {t("wordbook.progress.tomorrow", { n: loaded?.tomorrow ?? 0 })}
          </Text>
        </View>
      )}
    </>
  );
}

/** One label's count, pressed to scroll to its group; one with no items has none. DUE's is the count alone, beside PRACTISE in its tile. */
function CountTile({ label, loaded }: { label: Label; loaded: Counts | null }) {
  const t = useTranslations();
  const n = loaded?.counts[label] ?? 0;
  const tomorrow = loaded?.tomorrow ?? 0;
  const isDue = label === "due";
  const tile = [styles.tile, { backgroundColor: LABEL_COLOR[label] }];
  const style = isDue ? styles.dueCount : [...tile, styles.narrow];
  const inner = <LabelCount label={label} loaded={loaded} />;

  const count =
    loaded && n > 0 ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          isDue && tomorrow > 0
            ? t("wordbook.progress.dueTomorrowAria", { n, tomorrow })
            : t("wordbook.progress.countAria", {
                n,
                label: t(`wordbook.labels.${label}`).toLowerCase(),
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
        accessibilityLabel={`${t(`wordbook.labels.${label}`)} ${n}`}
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
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: 8,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  narrow: { flex: 1, minWidth: 0 },
  due: {
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingRight: 16,
  },
  dueCount: { flex: 1, gap: 6, minWidth: 0 },
  // Pressed in, as a button.
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  // On a narrow phone a long name goes under its meter.
  name: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 6,
    rowGap: 4,
  },
  label: {
    flexShrink: 1,
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.ink,
  },
  tightLabel: { letterSpacing: 0 },
  n: {
    fontFamily: fonts.pixelBold,
    fontSize: 22,
    lineHeight: 24,
    color: colors.ink,
  },
  tomorrow: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 1,
    color: colors.muted,
  },
  block: { alignSelf: "flex-start", backgroundColor: colors.skeletonInk },
  unseen: { opacity: 0 },
});
