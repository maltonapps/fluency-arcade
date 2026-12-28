import type { LangText } from "@fluency-arcade/core/game/types";
import type { TextStyle } from "react-native";

/** Where a language's words may break onto a new line, in a browser (`wordBreak.web.ts`); a phone has no such style. */
export const wordBreak = (_t: Pick<LangText, "wordBreak">): TextStyle | null =>
  null;
