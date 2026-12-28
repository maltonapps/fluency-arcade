import { PixelArt } from "@/components/ui/PixelArt";
import { colors } from "@/theme/theme";

/** The web's `LockIcon`. */
const LOCK_ROWS = ["01110", "10001", "10001", "11111", "11111", "11111"];

/** The small lock on a part that is premium (round 80, page 2, option B), each of its 5 by 6 pixels `px` points. */
export function LockIcon({
  px = 2.5,
  color = colors.muted,
}: {
  px?: number;
  color?: string;
}) {
  return <PixelArt rows={LOCK_ROWS} px={px} color={color} />;
}
