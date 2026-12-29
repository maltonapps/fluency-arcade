import { PixelRatio, View } from "react-native";

import { wholePixels } from "@/lib/pixelGrid";
import { useScreenSize } from "@/lib/useScreenSize";
import { useTablet } from "@/lib/useTablet";
import { useWide } from "@/lib/WideScreen";

import { Rider } from "./Rider";
import { RoadArt } from "./RoadArt";
import { DECORATION, SCENE_BOX, useSceneSize } from "./sceneBox";

/** Game over's strip over the result: the road standing still, Stik's scooter parked on it. */
export function RoadStrip() {
  const tablet = useTablet();
  const wide = useWide();
  const { width: screen } = useScreenSize();
  const { size, onLayout } = useSceneSize();
  // Drawn from the first frame, so game over never opens on an empty sky.
  const width = size?.width ?? screen;
  const art = wholePixels(tablet ? 3 : 2, wide ? 1 : PixelRatio.get());

  return (
    <View
      {...DECORATION}
      style={[SCENE_BOX, { height: tablet ? 192 : 128 }]}
      onLayout={onLayout}
    >
      <RoadArt width={width} art={art} loopMs={0} still sky={false} />
      <Rider ride="parked" fxKey={0} width={width} art={art} />
    </View>
  );
}
