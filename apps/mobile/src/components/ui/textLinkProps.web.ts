import { SITE_URL } from "@/config/addresses";

import type { LinkProps, LinkTarget } from "./textLinkProps";

/** A real button for something in the app, and the browser's own link for a page, so Enter works on both. A page opens beside the app, which keeps what was typed. */
export const textLinkProps = ({ onPress, path }: LinkTarget): LinkProps =>
  onPress
    ? { accessibilityRole: "button", onPress }
    : {
        accessibilityRole: "link",
        // react-native-web's own, which React Native's types don't name.
        ...{
          href: `${SITE_URL}${path}`,
          hrefAttrs: { target: "_blank", rel: "noopener" },
        },
      };
