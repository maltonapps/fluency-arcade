import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { useScreenSize } from "@/lib/useScreenSize";
import { colors, fonts } from "@/theme/theme";

import { LabelMeter } from "./LabelMeter";

/** The most the device's font size grows a tile's name, so no word breaks; not at all on a narrow phone. */
const NAME_MAX_SCALE = 1.1;

/** Under this screen width a narrow tile's name goes under its meter, and DUE's is set as close as theirs (the web's 350px). */
const NAME_UNDER_WIDTH = 350;

/** A label's meter and name over its count; a flat block over the number's own line while it loads. */
export function LabelCount({
  label,
  n,
  tomorrow,
}: {
  label: Label;
  /** Null while loading. */
  n: number | null;
  /** DUE's alone: items coming due tomorrow. */
  tomorrow?: number;
}) {
  const t = useTranslations();
  const isDue = label === "due";
  const loading = n === null;
  const under = useScreenSize().width < NAME_UNDER_WIDTH;

  return (
    <>
      <View style={[styles.name, under && !isDue && styles.nameUnder]}>
        <LabelMeter label={label} size={6} />
        <Text
          maxFontSizeMultiplier={under ? 1 : NAME_MAX_SCALE}
          style={[styles.label, (under || !isDue) && styles.tightLabel]}
        >
          {t(`wordbook.labels.${label}`)}
        </Text>
      </View>
      <View style={[styles.count, loading && styles.block]}>
        <Text style={[styles.n, loading && styles.unseen]}>{n ?? "00"}</Text>
      </View>
      {/* Its line's room is kept with none due tomorrow, so nothing moves. */}
      {tomorrow !== undefined && (
        <View style={loading && styles.block}>
          <Text
            style={[styles.tomorrow, (loading || !tomorrow) && styles.unseen]}
          >
            {t("wordbook.progress.tomorrow", { n: tomorrow })}
          </Text>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  // A name too long for its meter's line goes under it.
  name: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 6,
    rowGap: 4,
  },
  // As the web's under 350px: every narrow tile's, so the three read alike.
  nameUnder: { flexDirection: "column", alignItems: "flex-start" },
  label: {
    flexShrink: 1,
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.ink,
  },
  tightLabel: { fontSize: 10.5, letterSpacing: 0 },
  // At the tile's foot, so the numbers stay in line where only some names wrap.
  count: { marginTop: "auto" },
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
