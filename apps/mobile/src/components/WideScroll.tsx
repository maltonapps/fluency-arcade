import type { ReactNode } from "react";
import {
  ScrollView,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from "react-native";

import type { Wide } from "@/lib/wideSize";

/**
 * What scrolls on a desktop page under its bar: to the window's edges, so
 * its scrollbar is there and no shadow, number tag or focus corner is cut
 * off. Its content keeps the page's width beside a scrollbar, so a row of
 * tiles never wraps for one. `above` is how far it reaches up over the space
 * over it, for what lies outside its first row.
 */
export function WideScroll({
  wide: { inside, vw, frame },
  above = 0,
  label,
  style,
  children,
}: {
  wide: Wide;
  above?: number;
  label?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { paddingBottom } = frame;
  const width = 100 * vw;
  const side = (width - inside) / 2;

  return (
    <ScrollView
      accessibilityLabel={label}
      style={{
        marginTop: -above,
        marginHorizontal: -side,
        marginBottom: -paddingBottom,
      }}
      contentContainerStyle={[
        styles.content,
        {
          width,
          paddingTop: above,
          paddingHorizontal: side,
          paddingBottom,
        },
        style,
      ]}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({ content: { flexGrow: 1 } });
