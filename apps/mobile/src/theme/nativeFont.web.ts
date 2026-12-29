import { nativeNameFontStack } from "@fluency-arcade/core/packs/index";
import type { TextStyle } from "react-native";

/** A language's own name in its pack's fonts, whatever the course is, as on the website; the words font for a pack that names none. */
export const nativeFont = (
  system: readonly string[] | undefined,
): TextStyle | null =>
  system ? { fontFamily: nativeNameFontStack(system) } : null;
