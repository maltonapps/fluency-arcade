import { useWindowDimensions, type ViewStyle } from "react-native";

import { wideSize } from "./wideSize";

/** A large phone's width: screens with no desktop layout stay this wide. */
export const PHONE_WIDTH = 430;

const COLUMN: ViewStyle = {
  width: "100%",
  maxWidth: PHONE_WIDTH,
  alignSelf: "center",
};

/** Keeps a screen or dialog at a phone's width, in the middle of a wide window. */
export function usePhoneColumn(): ViewStyle | null {
  const { width, height } = useWindowDimensions();

  return wideSize(width, height) ? COLUMN : null;
}
