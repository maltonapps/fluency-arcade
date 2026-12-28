import { FUSE_SEGMENTS } from "@fluency-arcade/core/config/game";
import { fuseSegmentOn } from "@fluency-arcade/core/game/roundClock";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { useTranslations } from "use-intl";

import { colors } from "@/theme/theme";

import { useBoardStyles } from "./boardStyles";

/** The fuse under the prompt. It burns in from both ends toward the middle. */
export function FuseBar({
  lit,
  style,
}: {
  lit: number;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTranslations();
  const board = useBoardStyles();

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t("timeLeftAria")}
      accessibilityValue={{ min: 0, max: FUSE_SEGMENTS, now: lit }}
      style={[styles.fuse, board?.fuse, style]}
    >
      {/* Index keys: the segments are fixed while shown. */}
      {Array.from({ length: FUSE_SEGMENTS }, (_, i) => (
        <View
          key={i}
          style={[styles.segment, fuseSegmentOn(i, lit) && styles.on]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fuse: {
    flexDirection: "row",
    gap: 3,
    width: "80%",
    height: 10,
    marginTop: 6,
  },
  segment: { flex: 1, backgroundColor: colors.track },
  on: { backgroundColor: colors.accent },
});
