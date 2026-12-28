import type { ReactNode } from "react";
import { type StyleProp, StyleSheet, Text, type TextStyle } from "react-native";

import { textLinkProps } from "@/components/ui/textLinkProps";

/** A link inside the consent line to one of the website's legal pages. */
export const LegalLink = ({
  path,
  style,
  children,
}: {
  path: "/terms" | "/privacy";
  style: StyleProp<TextStyle>;
  children: ReactNode;
}) => (
  <Text {...textLinkProps({ path })} style={[style, styles.focus]}>
    {children}
  </Text>
);

// The focus corners are placed on it.
const styles = StyleSheet.create({ focus: { position: "relative" } });
