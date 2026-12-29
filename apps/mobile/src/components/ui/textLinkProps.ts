import { openBrowserAsync } from "expo-web-browser";
import type { AccessibilityRole } from "react-native";

import { SITE_URL } from "@/config/addresses";

/** What a `TextLink` does: something in the app, or one of the website's legal pages opened. */
export type LinkTarget =
  | { onPress: () => void; path?: undefined }
  | { path: "/terms" | "/privacy" | "/credits"; onPress?: undefined };

/** What makes a `Pressable` or a `Text` that link. */
export interface LinkProps {
  accessibilityRole: AccessibilityRole;
  onPress?: () => void;
}

/** A link's role and press: a page opens in the browser sheet. A browser's are in `textLinkProps.web.ts`. */
export const textLinkProps = ({ onPress, path }: LinkTarget): LinkProps => ({
  accessibilityRole: "link",
  onPress: onPress ?? (() => void openBrowserAsync(`${SITE_URL}${path}`)),
});
