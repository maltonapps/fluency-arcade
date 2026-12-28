import {
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  type TextStyle,
} from "react-native";

import { colors, fonts } from "@/theme/theme";

import { type LinkTarget, textLinkProps } from "./textLinkProps";

/** A plain underlined link in the words font, tall enough to tap, as in the email sign-in: it does something in the app (`onPress`) or opens a page of the website (`path`). `labelStyle` sets its size and colour where they differ, as on the web. */
export function TextLink({
  label,
  labelStyle,
  ...target
}: {
  label: string;
  labelStyle?: StyleProp<TextStyle>;
} & LinkTarget) {
  return (
    <Pressable {...textLinkProps(target)} style={styles.link}>
      <Text style={[styles.label, labelStyle]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: { justifyContent: "center", minHeight: 44, paddingHorizontal: 6 },
  label: {
    fontFamily: fonts.words,
    fontSize: 17,
    color: colors.ink,
    textDecorationLine: "underline",
  },
});
