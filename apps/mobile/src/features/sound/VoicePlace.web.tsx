import type { ReactNode } from "react";
import { View, type ViewStyle } from "react-native";

/** No box of its own, so what is in it is laid out as without it: the browser's `visibility`, which React Native's styles don't name, takes it from the eye, the keys and screen readers alike. */
const place = (visibility: "visible" | "hidden") =>
  ({ display: "contents", visibility }) as unknown as ViewStyle;

/** A speaker or PLAY ALL, hidden with its place kept until the browser has a voice for it, so nothing moves when one comes. */
export const VoicePlace = ({
  canSay,
  children,
}: {
  canSay: boolean;
  children: ReactNode;
}) => <View style={place(canSay ? "visible" : "hidden")}>{children}</View>;
