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
import { LEAST_FONT } from "@/lib/fitStep";
import { useNarrow } from "@/lib/useNarrow";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts, pixelShadow } from "@/theme/theme";

import { narrowFont, phoneTile, useLevelWide, wideFont } from "./levelStyles";

/** The tick on a tapped tile (board Lv59Kit), on a 6 × 5 pixel grid. */
export const TICK = ["000001", "000010", "100100", "011000", "001000"] as const;

/** The gap between a desktop's five columns. */
export const WIDE_GAP = 12;
const TYPE = { columns: 5, gap: WIDE_GAP, room: 8, largest: 22 };

/** In a window under 720 wide: a phone's three columns and type (`BandStep`'s grid). */
const NARROW_TYPE = { columns: 3, gap: 8, room: 8, largest: 19 };

/** A tile's share of a phone's row: three to a row, or two where three and their gaps don't fit. */
const SHARE = 0.315;

/** A phone's tile in a browser `narrow` wide, by the columns its row has; a little of its room is spare, for a scrollbar beside the page. */
const narrowType = (narrow: number) => {
  const { gap } = NARROW_TYPE;
  const row = phoneTile(narrow, { columns: 1, gap });
  const columns = 3 * SHARE * row + 2 * gap <= row ? 3 : 2;

  return { ...NARROW_TYPE, columns, room: 12 };
};

/** A browser tile's entry: it wraps between its words, and none is split, at a hyphen or in a script without spaces, unless it is too wide at `LEAST_FONT`. */
function WebWord({
  text,
  lang,
  font,
}: {
  text: string;
  lang: LanguageInfo;
  font: number;
}) {
  return (
    <Text style={[styles.webWord, { fontSize: font }]}>
      {/* Index keys: the words are fixed while shown. */}
      {text.split(" ").map((word, i) => (
        <Fragment key={i}>
          {i > 0 && " "}
          <LangText
            t={langText(lang, word)}
            style={font > LEAST_FONT && NO_WRAP}
          />
        </Fragment>
      ))}
    </Text>
  );
}

/** CSS's own, which React Native's styles don't name; only a browser's tiles use it. */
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
  const narrow = useNarrow();
  const five = useLevelWide() !== null;
  // Null in the phone app, which shrinks the word itself.
  const webFont = wide
    ? wideFont(text, wide, five ? TYPE : NARROW_TYPE)
    : narrow && narrowFont(text, narrow, narrowType(narrow));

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
        webFont !== null && styles.webTile,
        five && styles.fiveTile,
        wide && hovered && styles.hover,
        on && styles.tileOn,
      ]}
    >
      {webFont !== null ? (
        <WebWord text={text} lang={lang} font={webFont} />
      ) : (
        <LangText
          t={langText(lang, text)}
          numberOfLines={1}
          adjustsFontSizeToFit
          style={styles.word}
        />
      )}
      {on && (
        <View style={webFont !== null && styles.webTick}>
          <PixelArt
            rows={TICK}
            px={2}
            color={webFont !== null ? colors.white : colors.ink}
          />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: `${100 * SHARE}%`,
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
  webTile: { height: "auto", minHeight: 50, paddingHorizontal: 1 },
  fiveTile: { width: "17%", minHeight: 64 },
  hover: { borderColor: colors.ink },
  // Over the tile's corner, clear of the word (#1394).
  webTick: {
    position: "absolute",
    top: -9,
    right: -9,
    padding: 3,
    backgroundColor: colors.ink,
  },
  webWord: {
    maxWidth: "100%",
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
