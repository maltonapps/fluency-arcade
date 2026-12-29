import { StyleSheet, Text } from "react-native";

import { colors, fonts } from "@/theme/theme";

/** The account's initial on a teal square, as the web's account chip draws it. Decorative: the control around it names the account. */
export function AccountInitial({
  name,
  large = false,
}: {
  name: string;
  /** At the head of a desktop's menu. */
  large?: boolean;
}) {
  return (
    <Text aria-hidden style={[styles.initial, large && styles.large]}>
      {(Array.from(name).at(0) ?? "").toUpperCase()}
    </Text>
  );
}

const styles = StyleSheet.create({
  initial: {
    flexShrink: 0,
    width: 28,
    height: 28,
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    lineHeight: 28,
    textAlign: "center",
    color: colors.ink,
    backgroundColor: colors.player,
  },
  large: { width: 44, height: 44, fontSize: 26, lineHeight: 44 },
});
