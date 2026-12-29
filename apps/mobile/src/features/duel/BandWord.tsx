import type { ComponentProps } from "react";
import { StyleSheet } from "react-native";

import { LangText } from "@/components/LangText";
import { BAND_STEPS, fitStep } from "@/lib/fitStep";
import { pixelWidth } from "@/lib/pickFont";
import { useNarrow } from "@/lib/useNarrow";
import { useWide } from "@/lib/WideScreen";
import { boardRoom } from "@/lib/wideSize";
import { colors } from "@/theme/theme";

import { useBoardStyles } from "./boardStyles";

/** A phone's band: its label's type, the gap after it and the padding at its sides. */
export const BAND = {
  label: { fontSize: 18, letterSpacing: 2 },
  gap: 14,
  pad: 16,
} as const;

/** A band's word, on one line beside its label: a phone shrinks it itself, and a browser's is worked out, by the website's steps. */
export function BandWord({
  t,
  label,
}: {
  t: ComponentProps<typeof LangText>["t"];
  label: string;
}) {
  const wide = useWide();
  const board = useBoardStyles();
  const narrow = useNarrow();
  const room = wide ? boardRoom(wide) : narrow;

  if (room === null) {
    return (
      <LangText
        t={t}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={styles.word}
      />
    );
  }

  const { fontSize, letterSpacing } = board?.bandLabel ?? BAND.label;
  const { fontSize: most } = board?.bandWord ?? styles.word;
  const taken =
    pixelWidth(label, fontSize, letterSpacing) +
    BAND.gap +
    2 * Number(board?.band.paddingHorizontal ?? BAND.pad);
  const font = most * fitStep([t.text], most, room - taken, BAND_STEPS);

  return (
    <LangText
      t={t}
      style={[styles.word, { fontSize: font, lineHeight: font }]}
    />
  );
}

const styles = StyleSheet.create({
  word: { flexShrink: 1, fontSize: 26, color: colors.ink },
});
