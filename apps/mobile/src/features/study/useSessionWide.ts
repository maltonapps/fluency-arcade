import { useWindowDimensions } from "react-native";

import { useWide } from "@/lib/WideScreen";
import type { Wide } from "@/lib/wideSize";

/** Up to this width the website keeps a phone's sizes for a flashcard session (`session.module.css`). */
const PHONE_SIZES = 760;

/** The desktop sizes for a flashcard session; null where it keeps a phone's, in a window up to 760 wide too. */
export function useSessionWide(): Wide | null {
  const { width } = useWindowDimensions();
  const wide = useWide();

  return width > PHONE_SIZES ? wide : null;
}
