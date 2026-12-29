import {
  type LangText as LangTextValue,
  langText,
} from "@fluency-arcade/core/game/types";
import type { LanguageInfo } from "@fluency-arcade/core/packs/types";
import { type ComponentRef, type Ref, useRef } from "react";
import {
  type GestureResponderEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { usePlaySound } from "@/features/sound/usePlaySound";
import { groupProps } from "@/lib/ariaProps";
import { letterEms } from "@/lib/ems";
import { LEAST_FONT } from "@/lib/fitStep";
import { pickFont } from "@/lib/pickFont";
import { useArrowFocus } from "@/lib/useArrowFocus";
import { useFirstFocus } from "@/lib/useFirstFocus";
import { useKey } from "@/lib/useKey";
import { useNarrow } from "@/lib/useNarrow";
import { useSettledPress } from "@/lib/useSettledPress";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { phoneTile, useLevelWide, wideFont } from "./levelStyles";

const GAP = 12;
const HEIGHT = 60;
/** The right column's, inside the panel. */
const SHADOW = 4;

/** A desktop's row of four, each with its edges, padding and key beside the text. */
const TYPE = { columns: 4, gap: GAP, room: 54, largest: 19 };

/** A phone's two by two, in a browser: the largest type at which a meaning is whole in its tile. */
const narrowFont = (text: string, narrow: number) =>
  pickFont(
    [text],
    {
      width: phoneTile(narrow - SHADOW, { columns: 2, gap: GAP }) - 24,
      height: HEIGHT - 2 * BORDER,
      fontScale: 1,
      most: 19,
      least: LEAST_FONT,
    },
    letterEms,
  );

/** One question's meanings; the next question mounts its own, so on a desktop the keys start on its first. */
export function Meanings({
  options,
  lang,
  onAnswer,
}: {
  options: readonly string[];
  lang: LanguageInfo;
  onAnswer: (option: string) => void;
}) {
  const t = useTranslations();
  const wide = useLevelWide() !== null;
  const keyed = useWide() !== null;
  const settled = useSettledPress(options);
  const playSound = usePlaySound();
  const row = useRef<ComponentRef<typeof View>>(null);
  const first = useFirstFocus(keyed);

  useArrowFocus(row);

  return (
    <View
      ref={row}
      {...groupProps(t("levelCheck.meanings"))}
      style={[styles.meanings, wide && styles.wideMeanings]}
    >
      {options.map((option, i) => (
        <Meaning
          key={option}
          ref={i === 0 ? first : undefined}
          keyNumber={keyed ? i + 1 : null}
          text={langText(lang, option)}
          onPress={settled(() => {
            playSound("click");
            onAnswer(option);
          })}
        />
      ))}
    </View>
  );
}

/** One meaning to pick; on a desktop its number key picks it too. */
function Meaning({
  ref,
  keyNumber,
  text,
  onPress,
}: {
  ref?: Ref<ComponentRef<typeof View>>;
  /** Null on a phone's layout, which has no keys. */
  keyNumber: number | null;
  text: LangTextValue;
  onPress: (press?: GestureResponderEvent) => void;
}) {
  const wide = useLevelWide();
  const narrow = useNarrow();

  useKey(String(keyNumber), onPress, keyNumber !== null);

  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed, hovered }) => [
        styles.meaning,
        narrow !== null && styles.webMeaning,
        wide && styles.wideMeaning,
        wide && hovered && styles.hover,
        pressed && styles.pressed,
      ]}
    >
      {wide && (
        <View aria-hidden style={styles.key}>
          <Text style={styles.keyName}>{keyNumber}</Text>
        </View>
      )}
      <LangText
        t={text}
        // A browser can't shrink a text itself, only cut it short.
        numberOfLines={wide || narrow ? undefined : 2}
        adjustsFontSizeToFit
        style={[
          styles.meaningText,
          narrow !== null && [
            styles.webText,
            { fontSize: narrowFont(text.text, narrow) },
          ],
          wide && [
            styles.wideMeaningText,
            { fontSize: wideFont(text.text, wide, TYPE) },
          ],
        ]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  meanings: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GAP,
    paddingRight: SHADOW,
  },
  meaning: {
    width: "46%",
    flexGrow: 1,
    height: HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  // As tall as its lines, and no wider than its tile: a word too long for it breaks.
  webMeaning: { height: "auto", minHeight: HEIGHT },
  webText: { maxWidth: "100%" },
  // Pressed in: the tile moves onto its shadow.
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  wideMeanings: { flexWrap: "nowrap", paddingRight: 0 },
  wideMeaning: {
    flex: 1,
    width: "auto",
    height: "auto",
    minHeight: HEIGHT,
    flexDirection: "row",
    gap: 8,
  },
  hover: { backgroundColor: colors.accentPale },
  key: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderWidth: 2,
    borderColor: colors.ink,
  },
  keyName: { fontFamily: fonts.pixel, fontSize: 11, color: colors.ink },
  // Beside its key: a long one wraps.
  wideMeaningText: { flexShrink: 1 },
  meaningText: { fontSize: 19, color: colors.ink, textAlign: "center" },
});
