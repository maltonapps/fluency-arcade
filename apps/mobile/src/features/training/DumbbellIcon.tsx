import { PixelArt } from "@/components/ui/PixelArt";

/** The web's `DumbbellIcon`. */
const ROWS = [
  "011000110",
  "111000111",
  "111111111",
  "111111111",
  "111000111",
  "011000110",
] as const;

/** Daily training's pixel dumbbell on its hub card, as wide as LESSONS' and WORDBOOK's icons, 42. */
export function DumbbellIcon({ color }: { color: string }) {
  return <PixelArt rows={ROWS} px={42 / 9} color={color} />;
}
