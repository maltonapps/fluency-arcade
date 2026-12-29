import { langText } from "@fluency-arcade/core/game/types";
import type { LanguageInfo } from "@fluency-arcade/core/packs/types";
import { type ComponentRef, Fragment, type Ref } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  type TextStyle,
  View,
} from "react-native";

import { LangText } from "@/components/LangText";
import { PixelArt } from "@/components/ui/PixelArt";
import { usePlaySound } from "@/features/sound/usePlaySound";
import { pressedProps } from "@/lib/ariaProps";
import { useWide } from "@/lib/WideScreen";
import type { Wide } from "@/lib/wideSize";
import { colors, fonts, pixelShadow } from "@/theme/theme";

import { useLevelWide, wideFont } from "./levelStyles";

/** The tick on a tapped tile (board Lv59Kit), on a 6 × 5 pixel grid. */
export const TICK = ["000001", "000010", "100100", "011000", "001000"] as const;

/** The gap between a desktop's five columns. */
export const WIDE_GAP = 12;
const TYPE = { columns: 5, gap: WIDE_GAP, room: 8, largest: 22 };

/** In a window from 600 to 720 wide: a phone's three columns and type (`BandStep`'s grid). */
const NARROW_TYPE = { columns: 3, gap: 8, room: 8, largest: 19 };

/** A desktop tile's entry: it wraps between its words, and none is split, at a hyphen or in a script without spaces. */
function WideWord({
  text,
  lang,
  wide,
  type,
}: {
  text: string;
  lang: LanguageInfo;
  wide: Wide;
  type: typeof TYPE;
}) {
  return (
    <Text style={[styles.wideWord, { fontSize: wideFont(text, wide, type) }]}>
      {/* Index keys: the words are fixed while shown. */}
      {text.split(" ").map((word, i) => (
        <Fragment key={i}>
          {i > 0 && " "}
          <LangText t={langText(lang, word)} style={NO_WRAP} />
        </Fragment>
      ))}
    </Text>
  );
}

/** CSS's own, which React Native's styles don't name; only a desktop's tiles use it. */
const NO_WRAP = { whiteSpace: "nowrap" } as TextStyle;

/** One of a band's tiles: a word or a made-up one, a toggle tapped as known. */
export function BandTile({
  ref,
  text,
  lang,
  on,
  onToggle,
}: {
  ref?: Ref<ComponentRef<typeof View>>;
  text: string;
  lang: LanguageInfo;
  on: boolean;
  onToggle: () => void;
}) {
  const playSound = usePlaySound();
  const wide = useWide();
  const five = useLevelWide() !== null;

  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      {...pressedProps(on)}
      onPress={() => {
        playSound("toggle");
        onToggle();
      }}
      style={({ hovered }) => [
        styles.tile,
        wide && styles.wideTile,
        five && styles.fiveTile,
        wide && hovered && styles.hover,
        on && styles.tileOn,
      ]}
    >
      {wide ? (
        <WideWord
          text={text}
          lang={lang}
          wide={wide}
          type={five ? TYPE : NARROW_TYPE}
        />
      ) : (
        <LangText
          t={langText(lang, text)}
          numberOfLines={1}
          adjustsFontSizeToFit
          style={styles.word}
        />
      )}
      {on && (
        <View style={wide && styles.wideTick}>
          <PixelArt
            rows={TICK}
            px={2}
            color={wide ? colors.white : colors.ink}
          />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    // Three to a row: a third of the row, less the gaps.
    width: "31.5%",
    flexGrow: 1,
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 4,
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: colors.line,
  },
  // Each row as tall as its tallest.
  wideTile: { height: "auto", minHeight: 50, paddingHorizontal: 1 },
  fiveTile: { width: "17%", minHeight: 64 },
  hover: { borderColor: colors.ink },
  // Over the tile's corner, clear of the word (#1394).
  wideTick: {
    position: "absolute",
    top: -9,
    right: -9,
    padding: 3,
    backgroundColor: colors.ink,
  },
  wideWord: {
    fontFamily: fonts.words,
    textAlign: "center",
    color: colors.ink,
  },
  tileOn: {
    backgroundColor: colors.player,
    borderColor: colors.ink,
    boxShadow: pixelShadow(3, colors.ink),
  },
  word: { flexShrink: 1, fontSize: 19, color: colors.ink },
});
