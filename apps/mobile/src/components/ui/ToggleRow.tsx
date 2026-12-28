import {
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  type TextStyle,
  View,
} from "react-native";

import { usePlaySound } from "@/features/sound/usePlaySound";
import { langProps } from "@/lib/langProps";
import { BORDER, colors, fonts } from "@/theme/theme";

/** The options in rows of `cols`, the last row with what is left. */
function rowsOf<T>(options: readonly T[], cols: number): T[][] {
  return Array.from({ length: Math.ceil(options.length / cols) }, (_, r) =>
    options.slice(r * cols, (r + 1) * cols),
  );
}

/** One option: `lang` names a label in a language of its own. */
type ToggleOption<T> = {
  value: T;
  label: string;
  off?: boolean;
  lang?: string;
};

/**
 * A one-of-several switch: its options side by side, the chosen one gold
 * (or teal). Choosing another ticks (ADR 0016). An `off` option doesn't
 * apply now: it stays in place, greyed, and can't be chosen. With `cols`
 * the options wrap into rows of that many, joined by ink lines, as the
 * Wordbook's filters, a last row with fewer filling the line; a name too long for its cell takes a second line
 * (TOPIC's on a narrow phone) rather than being cut short.
 */
export function ToggleRow<T extends string>({
  label,
  options,
  value,
  onChange,
  onBoard = false,
  tone = "gold",
  cols,
  labelStyle,
}: {
  /** The group's name, for screen readers. */
  label: string;
  options: readonly ToggleOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** On the light board, where the options are in ink; otherwise on the dark grid. */
  onBoard?: boolean;
  tone?: "gold" | "teal";
  /** Smaller options, this many to a row in a joined grid. */
  cols?: number;
  /** The names' type where a long one needs it smaller (a scene's difficulties); not with `cols`. */
  labelStyle?: StyleProp<TextStyle>;
}) {
  const playSound = usePlaySound();
  const grid = cols != null;

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={grid ? styles.grid : [styles.row, onBoard && styles.rowOnBoard]}
    >
      {/* Index keys: the rows are fixed while shown. */}
      {rowsOf(options, cols ?? options.length).map((row, r) => (
        <View key={r} style={grid ? styles.gridRow : styles.line}>
          {row.map((option) => {
            const on = option.value === value;

            return (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                aria-checked={on}
                aria-disabled={option.off}
                disabled={option.off}
                onPress={() => {
                  if (!on) {
                    playSound("toggle");
                  }

                  onChange(option.value);
                }}
                style={[
                  styles.option,
                  grid && styles.optionSmall,
                  on && (tone === "teal" ? styles.onTeal : styles.onGold),
                  option.off && styles.off,
                ]}
              >
                <Text
                  {...(option.lang !== undefined && langProps(option.lang))}
                  numberOfLines={grid ? 2 : undefined}
                  style={
                    grid
                      ? [
                          styles.small,
                          on && styles.smallOn,
                          // The chosen one keeps its ink when greyed, so a greyed row still shows its value.
                          option.off && !on && styles.labelOff,
                        ]
                      : [
                          styles.label,
                          labelStyle,
                          (on || onBoard) && styles.labelInk,
                          option.off && styles.labelOff,
                        ]
                  }
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { borderWidth: BORDER, borderColor: colors.line },
  rowOnBoard: { borderColor: colors.ink },
  line: { flexDirection: "row" },
  // The ink behind the options shows through the gaps as their joins.
  grid: {
    gap: 3,
    backgroundColor: colors.ink,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  gridRow: { flexDirection: "row", gap: 3 },
  option: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  optionSmall: {
    minHeight: 34,
    paddingHorizontal: 2,
    backgroundColor: colors.board,
  },
  onGold: { backgroundColor: colors.accent },
  onTeal: { backgroundColor: colors.player },
  label: {
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 2,
    color: colors.board,
  },
  labelInk: { color: colors.ink },
  off: { backgroundColor: colors.track },
  labelOff: { color: colors.muted },
  small: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    color: colors.ink,
    textAlign: "center",
  },
  smallOn: { fontFamily: fonts.pixelBold },
});
