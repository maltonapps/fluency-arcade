import type { BreakdownRow as Row } from "@fluency-arcade/core/features/progress-page/breakdown";
import { percentText } from "@fluency-arcade/core/features/progress-page/figureText";
import { type ReactNode, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { colors, fonts } from "@/theme/theme";

import { Ring } from "./Ring";
import { rowLabel } from "./rowLabel";
import { LINE_GAP, LINE_H, useRowLines } from "./RowLines";
import { Spark } from "./Spark";

/** The card's ▼ (▲ once open), as round 73's boards draw it. */
const TOGGLE = ["1111111", "0111110", "0011100", "0001000"] as const;

/** The card's RIGHT ring: the web's 72px ring, at a phone's 64. */
const RING = 64;

/** A card's name line, its body (the ring and the figure lines; NOT PLAYED YET beside the ring on a row never played) and its spark. */
function CardHead({
  name,
  spoken,
  point,
  row,
  open,
}: {
  name: ReactNode;
  spoken: string;
  point: boolean;
  row: Row | null;
  open: boolean;
}) {
  const t = useTranslations();
  const lines = useRowLines(spoken, row);
  const series = row?.series ?? null;
  const unplayed = row !== null && series === null;

  return (
    <>
      <View style={styles.nameLine}>
        <Text style={[styles.name, unplayed && styles.nameUnplayed]}>
          {name}
        </Text>
        {!unplayed && (
          <View style={[styles.toggle, open && styles.toggleOpen]}>
            <PixelArt
              rows={open ? [...TOGGLE].reverse() : TOGGLE}
              px={2}
              color={open ? colors.white : colors.ink}
            />
          </View>
        )}
      </View>
      <View style={[styles.body, point && styles.pointBody]}>
        <View style={styles.top}>
          <Ring
            size={72}
            thick={0.14}
            shares={[series?.window.right ?? null]}
            label={null}
            style={styles.ring}
          >
            {(series || unplayed) && (
              <Text numberOfLines={1} style={styles.ringFigure}>
                {percentText(t, series?.window.right ?? null)}
              </Text>
            )}
          </Ring>
          {unplayed ? (
            <Text style={styles.notPlayed}>
              {t("progressPage.breakdown.notPlayed")}
            </Text>
          ) : (
            <View style={styles.beside}>
              <View style={styles.slot}>{lines.right}</View>
              <View style={styles.slot}>{!point && lines.solid}</View>
            </View>
          )}
        </View>
        {!unplayed && lines.speed}
        {!unplayed && point && lines.solid}
      </View>
      <Spark row={row} />
    </>
  );
}

/**
 * One row's card (round 73, option B's phone board; the web's `RowHead`
 * at its narrow step): its name and its ▼, a RIGHT ring with the share in
 * it beside RIGHT's change this week and SOLID now with its change, SPEED
 * with five too-slow pips and the share across under them (a grammar
 * row's SOLID, its label, under SPEED), then the small chart. Tapping a
 * played card opens its charts (`children`) under it, or closes them, and
 * leaves the other cards as they are, so nothing above it moves (#1484).
 * While loading
 * (`row` null) the figures are flat blocks and the ring a track; a row
 * never played is a muted card with NOT PLAYED YET that doesn't open, as
 * tall as a played one.
 */
export function BreakdownRow({
  name,
  spoken,
  point,
  row,
  children,
}: {
  /** A grammar row's form and meaning each in its own language. */
  name: ReactNode;
  /** The row's name in words, for its accessibility label. */
  spoken: string;
  /** A grammar row's: its SOLID line under SPEED. */
  point: boolean;
  /** Null while loading. */
  row: Row | null;
  /** The opened card's charts. */
  children: ReactNode;
}) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const series = row?.series ?? null;
  const unplayed = row !== null && series === null;
  const notPlayed = t("progressPage.breakdown.notPlayed");
  const head = (
    <CardHead name={name} spoken={spoken} point={point} row={row} open={open} />
  );

  return (
    <View
      style={[
        styles.card,
        unplayed && styles.cardUnplayed,
        open && styles.cardOpen,
      ]}
    >
      {series && row ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={rowLabel({ ...row, series }, spoken, t)}
          onPress={() => setOpen(!open)}
          style={styles.head}
        >
          {head}
        </Pressable>
      ) : (
        <View
          accessible={unplayed}
          accessibilityLabel={unplayed ? `${spoken}. ${notPlayed}` : undefined}
          style={styles.head}
        >
          {head}
        </View>
      )}
      {open && <View style={styles.opened}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  cardUnplayed: { backgroundColor: colors.board, borderColor: colors.line },
  cardOpen: {
    backgroundColor: colors.accentPale,
    boxShadow: `5px 5px 0 ${colors.ink}`,
  },
  head: { gap: 10, padding: 12 },
  nameLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    minHeight: 36,
  },
  name: {
    flexShrink: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 2,
    color: colors.ink,
  },
  nameUnplayed: { fontFamily: fonts.pixel, color: colors.muted },
  toggle: {
    alignItems: "center",
    justifyContent: "center",
    width: 36,
    height: 36,
    backgroundColor: colors.track,
  },
  toggleOpen: { backgroundColor: colors.ink },
  // The ring beside two lines, SPEED's line across under them.
  body: { gap: LINE_GAP, minHeight: RING + LINE_GAP + LINE_H },
  pointBody: { minHeight: RING + 2 * (LINE_GAP + LINE_H) },
  top: { flexDirection: "row", gap: 12 },
  ring: { width: RING },
  ringFigure: {
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    lineHeight: 16,
    color: colors.ink,
  },
  beside: { flex: 1, minWidth: 0, gap: LINE_GAP },
  slot: { flex: 1, justifyContent: "center" },
  notPlayed: {
    flex: 1,
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.muted,
  },
  opened: {
    marginHorizontal: 12,
    marginBottom: 12,
    padding: 12,
    backgroundColor: colors.track,
  },
});
