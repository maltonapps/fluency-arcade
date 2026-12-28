import { StyleSheet, Switch, Text, View } from "react-native";

import { colors, fonts } from "@/theme/theme";

/** A setting of the account page: its name and React Native's own switch in our colours (round 50, option A3). */
export function SwitchRow({
  name,
  value,
  disabled,
  onChange,
}: {
  name: string;
  value: boolean;
  disabled?: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <View style={switchRowStyles.row}>
      <Text style={switchRowStyles.name}>{name}</Text>
      <Switch
        accessibilityLabel={name}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{ false: colors.line, true: colors.accent }}
        ios_backgroundColor={colors.line}
        thumbColor={colors.ink}
      />
    </View>
  );
}

/** The row's look, for one with something else in the switch's place. */
export const switchRowStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
    minHeight: 44,
  },
  name: {
    flexShrink: 1,
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 3,
    color: colors.muted,
  },
});
