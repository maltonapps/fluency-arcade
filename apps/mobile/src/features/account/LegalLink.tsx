import { openBrowserAsync } from "expo-web-browser";
import type { ReactNode } from "react";
import { type StyleProp, Text, type TextStyle } from "react-native";

import { SITE_URL } from "@/config/addresses";

/** A link inside the consent line to one of the website's legal pages, which opens in the browser sheet. A browser's is `LegalLink.web.tsx`. */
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
    accessibilityRole="link"
    onPress={() => void openBrowserAsync(`${SITE_URL}${path}`)}
    style={style}
  >
    {children}
  </Text>
);
