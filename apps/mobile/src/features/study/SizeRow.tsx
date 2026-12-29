import { sizeMax } from "@fluency-arcade/core/features/study/studyOptions";
import Slider from "@react-native-community/slider";
import { StyleSheet, Text, View } from "react-native";
import { useFormatter, useTranslations } from "use-intl";

import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { RowLabel } from "./BoardRows";
import { rowStyles } from "./rowStyles";
import { SizeRange } from "./SizeRange";

/**
 * SIZE: the platform's slider from `min` to the deck's count (up to
 * `sizeMax`), styled to the board, and "10 / 12" beside it. Null `count`
 * while the deck is unknown (a failed read, the skeleton): the slider is
 * off and the total reads "–"; so is a deck with one size only. A desktop's
 * is the browser's own (`SizeRange`).
 */
export function SizeRow({
  size,
  min,
  count,
  onSize,
}: {
  size: number;
  min: number;
  count: number | null;
  onSize: (n: number) => void;
}) {
  const t = useTranslations();
  const format = useFormatter();
  const wide = useWide() !== null;
  const label = t("study.board.size");
  const max = count === null ? size : Math.max(sizeMax(count), 1);
  const low = Math.min(min, max);
  // One size only (a 5-word deck as a drill): the thumb sits at the right
  // end, as all of them, and the slider is off.
  const single = low >= max;
  const off = count === null || count === 0 || single;
  const text =
    count === null ? String(size) : t("study.count", { n: size, total: count });
  const least = single ? max - 1 : low;
  const value = [styles.sizeValue, wide && styles.wideValue];
  const of = (
    <Text style={[styles.sizeOf, wide && styles.wideOf]}>
      {" "}
      / {count === null ? "–" : format.number(count)}
    </Text>
  );

  return (
    <View style={[rowStyles.row, wide && styles.wideRow]}>
      <View style={wide && styles.wideLabel}>
        <RowLabel label={label} />
      </View>
      {wide ? (
        <SizeRange
          label={label}
          text={text}
          min={least}
          max={max}
          value={size}
          off={off}
          onSize={onSize}
        />
      ) : (
        <Slider
          accessibilityLabel={label}
          accessibilityValue={{ text }}
          style={styles.slider}
          minimumValue={least}
          maximumValue={max}
          step={1}
          value={size}
          disabled={off}
          onValueChange={(n) => onSize(Math.round(n))}
          minimumTrackTintColor={off ? colors.line : colors.ink}
          maximumTrackTintColor={colors.line}
          thumbTintColor={off ? colors.line : colors.player}
        />
      )}
      <View aria-hidden>
        {/* The greatest size, unseen, holds the room, so the slider keeps its width as it moves. */}
        <Text style={[value, styles.sizeRoom]}>
          {format.number(max)}
          {of}
        </Text>
        <Text style={[value, styles.sizeNow]}>
          {format.number(size)}
          {of}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  slider: { flex: 1, height: 44 },
  sizeValue: {
    minWidth: 64,
    textAlign: "right",
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    color: colors.ink,
  },
  sizeRoom: { opacity: 0 },
  sizeNow: { position: "absolute", right: 0 },
  sizeOf: { fontFamily: fonts.pixel, fontSize: 12, color: colors.softInk },
  wideRow: { gap: 12 },
  wideLabel: { width: 118 },
  wideValue: { minWidth: 66, fontSize: 17 },
  wideOf: { fontFamily: fonts.pixelBold, color: colors.muted },
});
