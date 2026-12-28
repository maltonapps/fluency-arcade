import type { ReactNode } from "react";
import { View, type ViewStyle } from "react-native";

/** The width a 7-pixel picture is drawn at on a phone's card. */
const ICON_WIDTH = 42;

/** A hub card's picture on a desktop, scaled with CSS's own `zoom` so one 7 pixels wide is `width`; a narrower one keeps that room, so every name in a row starts at the same place. */
export const CardIcon = ({
  width,
  children,
}: {
  width: number;
  children: ReactNode;
}) => (
  <View style={{ zoom: width / ICON_WIDTH, minWidth: ICON_WIDTH } as ViewStyle}>
    {children}
  </View>
);
