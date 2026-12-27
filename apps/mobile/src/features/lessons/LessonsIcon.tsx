import { StyleSheet, View } from "react-native";

import { PixelArt } from "@/components/ui/PixelArt";
import { colors } from "@/theme/theme";

/** The web's `LessonSquaresIcon`, 14 × 12: a word card's edges over three lesson squares done, the card's face, and two squares still to do. */
const CARD_ROWS = [
  "11111111111111",
  "11111111111111",
  "11000000000011",
  "11000000000011",
  "11000000000011",
  "11000000000011",
  "11111111111111",
  "11111111111111",
  "00000000000000",
  "00000000000000",
  "11011011000000",
  "11011011000000",
] as const;
const FACE_ROWS = [
  "00000000000000",
  "00000000000000",
  "00111111111100",
  "00111111111100",
  "00111111111100",
  "00111111111100",
] as const;
const TODO_ROWS = [
  ...Array.from({ length: 10 }, () => "00000000000000"),
  "00000000011011",
  "00000000011011",
];

/** An icon pixel: half the other cards' 6, as its grid is twice as fine. */
const PX = 3;

/** The hub's LESSONS card (#1342): a word card over five lesson squares, three done and two faint. */
export function LessonsIcon() {
  return (
    <View>
      <PixelArt rows={CARD_ROWS} px={PX} color={colors.player} />
      <View style={styles.over}>
        <PixelArt rows={FACE_ROWS} px={PX} color={colors.accent} />
      </View>
      <View style={styles.over}>
        <PixelArt rows={TODO_ROWS} px={PX} color={colors.muted} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  over: { position: "absolute", top: 0, left: 0 },
});
