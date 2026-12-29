import { getPackShell } from "@fluency-arcade/core/packs/index";
import type { LanguageInfo } from "@fluency-arcade/core/packs/types";
import {
  Pressable,
  StyleSheet,
  Text,
  type TextStyle,
  View,
} from "react-native";

import { langProps } from "@/lib/langProps";
import { nativeFont } from "@/theme/nativeFont";
import { BORDER, colors, fonts, pixelShadow, wideShadow } from "@/theme/theme";

import { type LanguageTiles, WIDE_LIFT } from "./languageTiles";
import { PackFlag } from "./PackFlag";

/** The picked tile's offset shadow. */
export const LIFT = 6;

/** The names under a tile's flag: the language's own, and its name in English. */
function Names({
  target,
  font,
  wide,
  on,
}: {
  target: LanguageInfo;
  font: TextStyle | null;
  wide: LanguageTiles | null;
  on: boolean;
}) {
  return (
    <>
      <Text
        {...langProps(target.code)}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[
          styles.native,
          font,
          { writingDirection: target.dir },
          wide && { fontSize: wide.native, lineHeight: wide.native },
          on && styles.inkText,
        ]}
      >
        {target.nativeName}
      </Text>
      <Text
        style={[
          styles.name,
          wide && [
            styles.wideName,
            {
              fontSize: wide.name,
              lineHeight: wide.name,
              letterSpacing: wide.track,
            },
          ],
          on && styles.inkText,
        ]}
      >
        {target.name.toUpperCase()}
      </Text>
    </>
  );
}

/**
 * One pack's tile: its flag on top, dimmed unless picked; under it a plate
 * with the target language's own name, in its own words, and its name in English.
 * On a desktop, the website's sizes (`wide`).
 */
export function PackTile({
  id,
  width,
  wide = null,
  on,
  onPick,
}: {
  id: string;
  width: number;
  wide?: LanguageTiles | null;
  on: boolean;
  onPick: (id: string) => void;
}) {
  const { target, flag, fonts: own } = getPackShell(id).meta;
  const font = nativeFont(own?.system);

  return (
    <Pressable
      accessibilityRole="radio"
      aria-checked={on}
      accessibilityLabel={target.name}
      // Tab stops once in the grid, on the picked tile, as on the website.
      tabIndex={wide && !on ? -1 : undefined}
      onPress={() => onPick(id)}
      style={({ hovered }) => [
        styles.tile,
        { width },
        wide && styles.wide,
        hovered && styles.hover,
        on && styles.tileOn,
        on && wide && wideShadow(WIDE_LIFT, colors.accent),
      ]}
    >
      {({ hovered }) => (
        <>
          <View
            style={[
              wide ? styles.wideFlag : styles.flag,
              on && wide && styles.wideFlagOn,
            ]}
          >
            <View style={!on && (hovered ? styles.flagHover : styles.flagDim)}>
              <PackFlag flag={flag} width={width - 2 * BORDER} />
            </View>
          </View>
          {wide ? (
            <View
              style={[styles.plate, { height: wide.plate, gap: wide.plateGap }]}
            >
              <Names target={target} font={font} wide={wide} on={on} />
            </View>
          ) : (
            <Names target={target} font={font} wide={null} on={on} />
          )}
        </>
      )}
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
  hover: { backgroundColor: colors.tileHover, borderColor: colors.line },
  wide: { alignItems: "stretch", paddingBottom: 0 },
  wideFlag: { borderBottomWidth: BORDER, borderColor: colors.muted },
  wideFlagOn: { borderColor: colors.accent },
  flagHover: { opacity: 0.9 },
  plate: { alignItems: "center", justifyContent: "center" },
  wideName: { fontFamily: fonts.pixelBold, color: colors.line },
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
