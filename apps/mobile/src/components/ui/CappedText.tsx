import {
  type StyleProp,
  StyleSheet,
  Text,
  type TextProps,
  type TextStyle,
} from "react-native";

import { useScreenSize } from "@/lib/useScreenSize";

/**
 * Text that grows with the phone's text size up to `maxScale` times its
 * own. It scales its type itself: on Android `maxFontSizeMultiplier` caps
 * only the type size, while line height and letter spacing keep growing.
 */
export function CappedText({
  maxScale,
  style,
  ...props
}: {
  maxScale: number;
  style: StyleProp<TextStyle>;
} & Omit<TextProps, "style" | "allowFontScaling" | "maxFontSizeMultiplier">) {
  const scale = Math.min(useScreenSize().fontScale, maxScale);
  const { fontSize, lineHeight, letterSpacing } =
    StyleSheet.flatten(style) ?? {};
  const scaled = (size: number | undefined) => size && size * scale;

  return (
    <Text
      allowFontScaling={false}
      style={[
        style,
        {
          fontSize: scaled(fontSize),
          lineHeight: scaled(lineHeight),
          letterSpacing: scaled(letterSpacing),
        },
      ]}
      {...props}
    />
  );
}
