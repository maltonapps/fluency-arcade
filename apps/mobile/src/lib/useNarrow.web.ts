import { useScreenSize } from "./useScreenSize.web";
import { useWide } from "./WideScreen.web";

/** The screen's width where a browser has the phone's layout; null on a desktop's. A browser can't shrink a text to fit, only cut it short, so there a text that must be whole gets its size from this width. */
export function useNarrow(): number | null {
  const { width } = useScreenSize();

  return useWide() ? null : width;
}
