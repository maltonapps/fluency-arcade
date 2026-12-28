import { StyleSheet, Text } from "react-native";

import { colors, fonts } from "@/theme/theme";

/** The account's initial on a teal square, as the web's account chip draws it. Decorative: the control around it names the account. */
export function AccountInitial({ name }: { name: string }) {
  return (
    <Text aria-hidden style={styles.initial}>
      {(Array.from(name).at(0) ?? "").toUpperCase()}
    </Text>
  );
}

const styles = StyleSheet.create({
  initial: {
    width: 28,
    height: 28,
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    lineHeight: 28,
    textAlign: "center",
    color: colors.ink,
    backgroundColor: colors.player,
  },
});
