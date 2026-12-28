import type { ReactNode } from "react";
import { PixelRatio, View, type ViewStyle } from "react-native";

import { useWide } from "@/lib/WideScreen";

/** The art's pixel on a phone's card, in points. */
const PX = 6;

/** A hub card's picture on a desktop, scaled with CSS's own `zoom` so one `across` pixels wide is about `width`: its pixels are whole screen ones, so no seam shows between them. A narrower one keeps that room, so every name in a row starts at the same place. */
export function CardIcon({
  width,
  across = 7,
  children,
}: {
  width: number;
  across?: number;
  children: ReactNode;
}) {
  const step = (useWide()?.s ?? 1) * PixelRatio.get();
  const zoom = Math.round((width / across) * step) / step / PX;

  return (
    <View style={{ zoom, minWidth: width / zoom } as ViewStyle}>
      {children}
    </View>
  );
}
