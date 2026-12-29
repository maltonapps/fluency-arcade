import { Image, StyleSheet } from "react-native";

import { ART } from "@/lib/pixelSteps";
import { useWide } from "@/lib/WideScreen";

import graveyard from "../../../assets/brand/wordbies/graveyard.png";

/** The picture, in art pixels. */
const PICTURE = { width: 384, height: 120 };

/** The graveyard along the bottom of a scene `width` wide, the night left above it. A desktop's scene can be wider than the picture, which then carries on. */
export function Graveyard({
  art = ART,
  width,
}: {
  art?: number;
  width: number;
}) {
  const size = { width: PICTURE.width * art, height: PICTURE.height * art };
  const copies = useWide() ? Math.ceil(width / size.width) : 1;

  return Array.from({ length: copies }, (_, i) => (
    <Image
      key={i}
      source={graveyard}
      aria-hidden
      style={[styles.picture, size, { left: i * size.width }]}
    />
  ));
}

const styles = StyleSheet.create({
  picture: { position: "absolute", bottom: 0 },
});
