import type { LangText } from "@fluency-arcade/core/game/types";
import type { TextStyle } from "react-native";

/** Where a language's words may break onto a new line, from its pack (Korean's between words only): CSS's `word-break`, which React Native's styles don't name. */
export const wordBreak = (t: Pick<LangText, "wordBreak">): TextStyle | null =>
  ({ wordBreak: t.wordBreak ?? "normal" }) as TextStyle;
