import type { BoardChoice } from "@fluency-arcade/core/features/study/studyBoard";
import { type ReactNode, useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

import { PixelArt } from "@/components/ui/PixelArt";
import { usePlaySound } from "@/features/sound/usePlaySound";
import { useScreenSize } from "@/lib/useScreenSize";
import { colors, fonts } from "@/theme/theme";

import { BOARD_SIZES, DOWN_ROWS } from "./boardArt";
import { ChoiceDialog } from "./ChoiceDialog";

/** Under this width a row's text is a step smaller, so its longest value fits. */
const NARROW = 360;

/** A row's label, on its left. */
export function RowLabel({ label }: { label: string }) {
  const narrow = useScreenSize().width < NARROW;

  return (
    <Text style={[styles.label, narrow && styles.labelNarrow]}>{label}</Text>
  );
}

/** A row's one line: its label on the left, its value and a down chevron on the right. */
export function RowFace({
  label,
  missed = false,
  children,
}: {
  label: string;
  /** LAST GAME's value shows in the rival's colour. */
  missed?: boolean;
  /** The value. */
  children: ReactNode;
}) {
  const narrow = useScreenSize().width < NARROW;

  return (
    <>
      <RowLabel label={label} />
      <Text
        style={[
          styles.value,
          narrow && styles.valueNarrow,
          missed && styles.missed,
        ]}
      >
        {children}
      </Text>
      <PixelArt rows={DOWN_ROWS} px={2} color={colors.ink} />
    </>
  );
}

/**
 * A row that opens its list in a pop-up (DECK, TOPIC, DIRECTION, TYPE,
 * LEVEL; #1415), pressed anywhere on it.
 */
export function MenuRow<T extends string>({
  label,
  value,
  choices,
  name,
  count,
  missed,
  onPick,
}: {
  label: string;
  value: T;
  choices: readonly BoardChoice<T>[];
  /** A choice as the row and its list show it. */
  name: (value: T) => string;
  /** DECK's word count, beside its name. */
  count?: string;
  missed?: boolean;
  onPick: (value: T) => void;
}) {
  const playSound = usePlaySound();
  const [open, setOpen] = useState(false);
  const shown = name(value);

  return (
    <>
      <Pressable
        accessibilityRole="combobox"
        accessibilityLabel={label}
        accessibilityValue={{
          text: count === undefined ? shown : `${shown} ${count}`,
        }}
        aria-expanded={open}
        onPress={() => {
          playSound("click");
          setOpen(true);
        }}
        style={({ pressed }) => [rowStyles.row, pressed && styles.pressed]}
      >
        <RowFace label={label} missed={missed}>
          {shown}
          {count !== undefined && <Text style={styles.count}> {count}</Text>}
        </RowFace>
      </Pressable>
      {open && (
        <ChoiceDialog
          title={label}
          value={value}
          choices={choices}
          name={name}
          onPick={onPick}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

/** Every row's box, with a thin line under it. */
export const rowStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: BOARD_SIZES.row,
    borderBottomWidth: 2,
    borderColor: colors.track,
  },
});

const styles = StyleSheet.create({
  pressed: { backgroundColor: colors.track },
  label: {
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.softInk,
  },
  labelNarrow: { fontSize: 11, letterSpacing: 0 },
  value: {
    flex: 1,
    textAlign: "right",
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    letterSpacing: 1,
    color: colors.ink,
  },
  valueNarrow: { fontSize: 14, letterSpacing: 0.5 },
  missed: { color: colors.rivalInk },
  count: { fontFamily: fonts.words, color: colors.softInk },
});
