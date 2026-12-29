import type { Round } from "@fluency-arcade/core/game/types";
import {
  type ComponentRef,
  type ReactNode,
  type RefObject,
  useRef,
} from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { groupProps } from "@/lib/ariaProps";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useArrowFocus } from "@/lib/useArrowFocus";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts } from "@/theme/theme";

import { BankTile } from "./BankTile";
import { bankFont, sentenceSizes, TILE_LINE } from "./sentenceType";

/**
 * The words still to place, each placed by a tap, as tall as an icon button
 * with the answer controls' gap (#1306). A placed word leaves a space of its
 * own width, so nothing moves. `tight` is Dance-off's (#1251): the words'
 * size, side padding and gap, set to fit, so the longest sentence's fit under the
 * floor. `children` (Sentence building's CHECK)
 * close the last row, wrapping only when it is full (the web's #1305). On a
 * desktop the tiles are centred at the strip's foot, in its height, with room
 * at their end for `children` to sit in the corner; the arrows move between
 * them, and with `tileRefs` the number keys place them, counted among those left.
 */
export function WordBank({
  round,
  placed,
  live,
  onPlace,
  tileRefs,
  tight,
  children,
}: {
  round: Round;
  placed: readonly number[];
  live: boolean;
  onPlace: (tile: number) => void;
  tileRefs?: RefObject<(ComponentRef<typeof View> | null)[]>;
  tight?: { font: number; pad: number; gap?: number };
  children?: ReactNode;
}) {
  const t = useTranslations();
  const { gap, slop } = useAnswerSizes();
  const bank = useRef<ComponentRef<typeof View>>(null);
  const look = useWideBank(round);
  const { chip, text } = useChipStyles(look, tight);
  const { code, dir } = round.answerLang;
  const left = round.options
    ?.map((_, i) => i)
    .filter((i) => !placed.includes(i));

  useArrowFocus(bank);

  return (
    <View
      ref={bank}
      {...groupProps(t("sentence.tileRow"))}
      style={[
        styles.bank,
        // From the row's start, so CHECK can take the last row's end.
        // The tiles' touch room at the top and start; the shadows' room covers the other sides.
        {
          marginTop: -slop,
          marginStart: -slop,
          paddingTop: slop,
          paddingStart: slop,
          gap: tight?.gap ?? gap,
          direction: dir,
          justifyContent: children ? "flex-start" : "center",
        },
        look && [styles.wideBank, look.bank],
        look && tight?.gap !== undefined && { gap: tight.gap },
      ]}
    >
      {/* Index keys: a round's tiles are fixed while it is shown. */}
      {round.options?.map((word, i) =>
        placed.includes(i) ? (
          <View
            key={i}
            aria-hidden
            style={[chip, styles.space, look && styles.wideSpace]}
          >
            <Text style={[text, styles.spaceText]}>{word}</Text>
          </View>
        ) : (
          <BankTile
            key={i}
            ref={(tile) => {
              if (tileRefs) {
                tileRefs.current[i] = tile;
              }
            }}
            keyNumber={tileRefs && left && left.indexOf(i) + 1}
            lang={code}
            live={live}
            onPress={() => onPlace(i)}
            style={chip}
          >
            <Text style={text}>{word}</Text>
          </BankTile>
        ),
      )}
      {look && children != null && <View style={look.room} />}
      {children}
    </View>
  );
}

/** A tile's box and its word, at a phone's sizes, a desktop's (`look`) or `tight`'s. */
function useChipStyles(
  look: ReturnType<typeof useWideBank>,
  tight: { font: number; pad: number } | undefined,
) {
  const { tap } = useAnswerSizes();
  const chip = [
    styles.chip,
    { minHeight: tap },
    look?.chip,
    tight && { paddingHorizontal: tight.pad },
  ];
  const text = [
    styles.text,
    look?.text,
    tight && {
      fontSize: tight.font,
      lineHeight: Math.round(tight.font * 1.3),
    },
  ];

  return { chip, text };
}

/** The website's desktop bank, its words at the size they fit the strip at; null on a phone's layout. */
function useWideBank(round: Round) {
  const wide = useWide();

  if (!wide) {
    return null;
  }

  const sizes = sentenceSizes(wide);
  const { font } = bankFont(round.options ?? [], wide);

  return {
    bank: { gap: sizes.tileGap, minHeight: sizes.bankHeight },
    chip: { minHeight: 0, maxWidth: "100%", ...sizes.chip },
    text: { fontSize: font, lineHeight: font * TILE_LINE },
    room: { width: sizes.checkWidth, height: sizes.checkHeight },
  } as const;
}

const styles = StyleSheet.create({
  bank: {
    flexDirection: "row",
    flexWrap: "wrap",
    // Room for the tiles' shadows.
    paddingRight: 4,
    paddingBottom: 4,
  },
  // The strip's own padding has the shadows' room.
  wideBank: {
    alignContent: "flex-end",
    justifyContent: "center",
    paddingRight: 0,
    paddingBottom: 0,
  },
  chip: {
    justifyContent: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: BORDER,
    borderColor: colors.ink,
  },
  space: { borderColor: colors.line },
  wideSpace: { borderStyle: "dashed" },
  text: {
    fontFamily: fonts.words,
    fontSize: 21,
    lineHeight: 26,
    color: colors.ink,
  },
  // Not a transparent colour: Android draws that as black.
  spaceText: { opacity: 0 },
});
