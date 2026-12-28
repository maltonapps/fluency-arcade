import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";

/** Draws its children, and `style`'s sizes, at the window's size step on a desktop layout (`Zoomed.web.tsx`); a phone draws them as they are. */
export const Zoomed = ({
  children,
}: {
  fits?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) => children;
