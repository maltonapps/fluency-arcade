import { useScreenSize } from "@/lib/useScreenSize";
import { TABLET_WIDTH } from "@/theme/theme";

/** Whether the screen is a tablet's (600dp and wider), not a phone's. */
export function useTablet() {
  return useScreenSize().width >= TABLET_WIDTH;
}
