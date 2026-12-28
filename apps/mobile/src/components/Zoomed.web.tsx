import type { ReactNode } from "react";
import { type StyleProp, View, type ViewStyle } from "react-native";

import { useWide } from "@/lib/WideScreen";

/**
 * Draws its children, and `style`'s sizes, at the window's size step
 * (`Wide`) on a desktop layout, so they are written at the website's `--s: 1`
 * sizes. CSS's own `zoom`, which React Native's styles don't name.
 */
export function Zoomed({
  style,
  children,
}: {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const wide = useWide();

  return wide ? (
    <View style={[{ zoom: wide.s } as ViewStyle, style]}>{children}</View>
  ) : (
    children
  );
}
