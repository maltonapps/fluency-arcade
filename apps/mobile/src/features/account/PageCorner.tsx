import { StyleSheet, View } from "react-native";

import { SoundButton } from "@/features/sound/SoundButton";
import { BORDER, colors } from "@/theme/theme";

import { AccountCorner } from "./AccountCorner";

/** The corner of a desktop page's top bar: the sound button and the account button in one frame, as on the website, so the account menu is on every page with a bar. */
export const PageCorner = () => (
  <View style={styles.frame}>
    <SoundButton inFrame />
    <AccountCorner />
  </View>
);

const styles = StyleSheet.create({
  frame: {
    flexDirection: "row",
    flexShrink: 1,
    height: 44,
    borderWidth: BORDER,
    borderColor: colors.line,
  },
});
