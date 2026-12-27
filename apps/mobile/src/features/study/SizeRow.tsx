import { sizeMax } from "@fluency-arcade/core/features/study/studyOptions";
import Slider from "@react-native-community/slider";
import { StyleSheet, Text, View } from "react-native";
import { useFormatter, useTranslations } from "use-intl";

import { colors, fonts } from "@/theme/theme";

import { RowLabel, rowStyles } from "./BoardRows";

/**
 * SIZE: the platform's slider from `min` to the deck's count (up to
 * `sizeMax`), styled to the board, and "10 / 12" beside it. Null `count`
 * while the deck is unknown (a failed read, the skeleton): the slider is
 * off and the total reads "–"; so is a deck with one size only.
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
  const label = t("study.board.size");
  const max = count === null ? size : Math.max(sizeMax(count), 1);
  const low = Math.min(min, max);
  // One size only (a 5-word deck as a drill): the thumb sits at the right
  // end, as all of them, and the slider is off.
  const single = low >= max;
  const off = count === null || count === 0 || single;
  const of = (
    <Text style={styles.sizeOf}>
      {" "}
      / {count === null ? "–" : format.number(count)}
    </Text>
  );

  return (
    <View style={rowStyles.row}>
      <RowLabel label={label} />
      <Slider
        accessibilityLabel={label}
        accessibilityValue={{
          text:
            count === null
              ? String(size)
              : t("study.count", { n: size, total: count }),
        }}
        style={styles.slider}
        minimumValue={single ? max - 1 : low}
        maximumValue={max}
        step={1}
        value={size}
        disabled={off}
        onValueChange={(n) => onSize(Math.round(n))}
        minimumTrackTintColor={off ? colors.line : colors.ink}
        maximumTrackTintColor={colors.line}
        thumbTintColor={off ? colors.line : colors.player}
      />
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {/* The greatest size, unseen, holds the room, so the slider keeps its width as it moves. */}
        <Text style={[styles.sizeValue, styles.sizeRoom]}>
          {format.number(max)}
          {of}
        </Text>
        <Text style={[styles.sizeValue, styles.sizeNow]}>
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
});
