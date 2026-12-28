import { StyleSheet, View } from "react-native";

import { PixelArt } from "@/components/ui/PixelArt";
import { colors } from "@/theme/theme";

/** The DAILY card's 7 × 8 flame and its pale core, the web app's. */
const CARD_ROWS = [
  "0001000",
  "0011000",
  "0011100",
  "0111110",
  "0111110",
  "1111111",
  "1111111",
  "0111110",
] as const;
const CARD_CORE = [
  "0000000",
  "0000000",
  "0000000",
  "0000000",
  "0000000",
  "0001000",
  "0011100",
] as const;

/** The streak chip's 7 × 9 flame and its white core (round 46, R46Kit). */
const CHIP_ROWS = [
  "0001000",
  "0001100",
  "0011100",
  "0011110",
  "0111110",
  "1111111",
  "1111111",
  "1111111",
  "0111110",
] as const;
const CHIP_CORE = [
  "0000000",
  "0000000",
  "0000000",
  "0000000",
  "0001000",
  "0011100",
  "0011100",
  "0011100",
  "0011100",
] as const;

/** The daily streak's pixel flame: on the hub's card in the card's colour and pixel size, or the streak chip's small orange one. */
export function PixelFlame({ card }: { card?: { color: string; px: number } }) {
  return (
    <View>
      <PixelArt
        rows={card ? CARD_ROWS : CHIP_ROWS}
        px={card?.px ?? 2}
        color={card ? card.color : colors.flame}
      />
      <View style={StyleSheet.absoluteFill}>
        <PixelArt
          rows={card ? CARD_CORE : CHIP_CORE}
          px={card?.px ?? 2}
          color={colors.board}
        />
      </View>
    </View>
  );
}
