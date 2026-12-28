import { getPackShell } from "@fluency-arcade/core/packs/index";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { langProps } from "@/lib/langProps";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { PackFlag } from "./PackFlag";

/** The picked tile's offset shadow. */
export const LIFT = 6;

/**
 * One pack's tile: its flag on top, dimmed unless picked; under it a plate
 * with the target language's own name, in its own words, and its name in English.
 */
export function PackTile({
  id,
  width,
  on,
  onPick,
}: {
  id: string;
  width: number;
  on: boolean;
  onPick: (id: string) => void;
}) {
  const { target, flag } = getPackShell(id).meta;

  return (
    <Pressable
      accessibilityRole="radio"
      aria-checked={on}
      accessibilityLabel={target.name}
      onPress={() => onPick(id)}
      style={[styles.tile, { width }, on && styles.tileOn]}
    >
      <View style={[styles.flag, !on && styles.flagDim]}>
        <PackFlag flag={flag} width={width - 2 * BORDER} />
      </View>
      <Text
        {...langProps(target.code)}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[
          styles.native,
          { writingDirection: target.dir },
          on && styles.inkText,
        ]}
      >
        {target.nativeName}
      </Text>
      <Text style={[styles.name, on && styles.inkText]}>
        {target.name.toUpperCase()}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: "center",
    paddingBottom: 6,
    backgroundColor: colors.tile,
    borderWidth: BORDER,
    borderColor: colors.muted,
  },
  tileOn: {
    backgroundColor: colors.board,
    borderColor: colors.accent,
    boxShadow: pixelShadow(LIFT, colors.accent),
  },
  flag: { marginBottom: 6 },
  flagDim: { opacity: 0.65 },
  native: {
    paddingHorizontal: 4,
    fontFamily: fonts.words,
    fontSize: 19,
    color: colors.board,
  },
  name: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.board,
  },
  inkText: { color: colors.ink },
});
