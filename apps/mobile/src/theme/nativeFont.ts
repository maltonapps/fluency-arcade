import type { TextStyle } from "react-native";

/** The font of a language's own name on its tile, in a browser (`nativeFont.web.ts`); a phone draws it with its own. */
export const nativeFont = (
  _system: readonly string[] | undefined,
): TextStyle | null => null;
