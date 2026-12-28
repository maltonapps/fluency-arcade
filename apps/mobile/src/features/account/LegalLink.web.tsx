import type { ReactNode } from "react";
import { type StyleProp, StyleSheet, Text, type TextStyle } from "react-native";

import { SITE_URL } from "@/config/addresses";

/** A link inside the consent line to one of the website's legal pages: the browser's own, so Tab and Enter reach it. It opens beside the app, which keeps what was typed. */
export const LegalLink = ({
  path,
  style,
  children,
}: {
  path: "/terms" | "/privacy";
  style: StyleProp<TextStyle>;
  children: ReactNode;
}) => (
  <Text
    // react-native-web's own, which React Native's types don't name.
    {...{
      href: `${SITE_URL}${path}`,
      hrefAttrs: { target: "_blank", rel: "noopener" },
    }}
    style={[style, styles.focus]}
  >
    {children}
  </Text>
);

// The focus corners are placed on it.
const styles = StyleSheet.create({ focus: { position: "relative" } });
