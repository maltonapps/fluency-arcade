import { ART_COLORS } from "@fluency-arcade/core/features/premium/premiumArt";
import { StyleSheet, View } from "react-native";

import { PixelArt } from "@/components/ui/PixelArt";
import { colors } from "@/theme/theme";

/** One of the premium screen's pictures, `width` points wide: a layer of pixels for each of its colours. Decorative. */
export function PremiumPicture({
  rows,
  width,
}: {
  rows: readonly string[];
  width: number;
}) {
  const px = width / (rows.at(0)?.length ?? 1);

  return (
    <View style={{ width, height: rows.length * px }}>
      {Object.entries(ART_COLORS).map(([letter, color]) => (
        <View key={letter} style={StyleSheet.absoluteFill}>
          <PixelArt
            rows={rows.map((row) =>
              row.replace(/./g, (pixel) => (pixel === letter ? "1" : "0")),
            )}
            px={px}
            color={colors[color]}
          />
        </View>
      ))}
    </View>
  );
}
