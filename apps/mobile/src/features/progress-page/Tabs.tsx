import { Pressable, StyleSheet, Text, View } from "react-native";

import { LockedPress } from "@/features/premium/LockedPress";
import { LockIcon } from "@/features/premium/LockIcon";
import { SLOP_44 } from "@/lib/tapSlop";
import { colors, fonts } from "@/theme/theme";

/** Up and down only: the next tab is beside it. */
const ROW_SLOP = { top: SLOP_44, bottom: SLOP_44 };

/**
 * The Progress page's switches (round 73, option B's phone board): one tab
 * per option, the chosen one in teal. On the dark grid (the window switch)
 * the others are dark, in one row; on a white card (BREAKDOWN's) they are
 * white, edged in ink, two to a line, an odd last one across the line. A
 * `locked` one opens the premium screen instead (round 80).
 */
export function Tabs<T extends string>({
  label,
  options,
  selected,
  onSelect,
  onCard = false,
}: {
  /** The switch's name, read out. */
  label: string;
  options: readonly { value: T; label: string; locked?: boolean }[];
  selected: T;
  onSelect: (value: T) => void;
  onCard?: boolean;
}) {
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={[styles.switch, onCard && styles.switchOnCard]}
    >
      {options.map((o) => {
        const on = o.value === selected;

        if (o.locked) {
          return (
            <LockedPress
              key={o.value}
              name={o.label}
              hitSlop={ROW_SLOP}
              style={[styles.option, styles.optionOnGrid, styles.optionLocked]}
            >
              <Text style={[styles.label, styles.labelLocked]}>{o.label}</Text>
              <LockIcon px={2} color={colors.line} />
            </LockedPress>
          );
        }

        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            // On a card the next line of tabs is too near for more room.
            hitSlop={onCard ? undefined : ROW_SLOP}
            onPress={() => onSelect(o.value)}
            style={[
              styles.option,
              onCard ? styles.optionOnCard : styles.optionOnGrid,
              on && styles.optionOn,
            ]}
          >
            <Text
              style={[
                styles.label,
                onCard && styles.labelOnCard,
                on && styles.labelOn,
              ]}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // The line colour shows between the options and round them.
  switch: {
    flexDirection: "row",
    gap: 3,
    backgroundColor: colors.line,
    borderWidth: 3,
    borderColor: colors.line,
  },
  switchOnCard: {
    flexWrap: "wrap",
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  option: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  // The web's phone step (13px, 6 each side), so 4 SEMAINES fits a third of a 320dp phone; a longer name wraps between its words.
  optionOnGrid: {
    flex: 1,
    paddingHorizontal: 6,
    backgroundColor: colors.screen,
  },
  // Half the line; a lone last one takes it all.
  optionOnCard: {
    flexBasis: "40%",
    flexGrow: 1,
    paddingHorizontal: 4,
    backgroundColor: colors.board,
  },
  // Closer than the others, so MIESIĄCE keeps one line beside its lock at 320dp.
  optionLocked: { flexDirection: "row", gap: 4, paddingHorizontal: 3 },
  optionOn: { backgroundColor: colors.player },
  label: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    textAlign: "center",
    letterSpacing: 1,
    color: colors.board,
  },
  labelLocked: { flexShrink: 1 },
  labelOnCard: { color: colors.ink },
  labelOn: { fontFamily: fonts.pixelBold, color: colors.ink },
});
