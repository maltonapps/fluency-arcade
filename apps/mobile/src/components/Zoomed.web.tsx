import type { ReactNode } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

import { useWide } from "@/lib/WideScreen";

/**
 * Draws its children, and `style`'s sizes, at the window's size step
 * (`Wide`) on a desktop layout, so they are written at the website's `--s: 1`
 * sizes. CSS's own `zoom`, which React Native's styles don't name. One that
 * `fits` is smaller in a short `FitsHeight` (`web.css`).
 */
export function Zoomed({
  style,
  fits = false,
  children,
}: {
  style?: StyleProp<ViewStyle>;
  fits?: boolean;
  children: ReactNode;
}) {
  const wide = useWide();

  if (!wide) {
    // No box of its own, but still a View: a window resized across 600 keeps what the children hold.
    return <View style={styles.none}>{children}</View>;
  }

  const zoom = fits ? `min(${String(wide.s)}, var(--s-fit, 9))` : wide.s;

  return <View style={[{ zoom } as ViewStyle, style]}>{children}</View>;
}

const styles = StyleSheet.create({ none: { display: "contents" } });
