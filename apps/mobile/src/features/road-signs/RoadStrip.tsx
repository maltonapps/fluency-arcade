import { PixelRatio, View } from "react-native";

import { useTablet } from "@/lib/useTablet";

import { Rider } from "./Rider";
import { RoadArt } from "./RoadArt";
import { wholePixels } from "./roadLayout";
import { DECORATION, SCENE_BOX, useSceneSize } from "./sceneBox";

/** Game over's strip over the result: the road standing still, Stik's scooter parked on it. */
export function RoadStrip() {
  const tablet = useTablet();
  const { size, onLayout } = useSceneSize();
  const art = wholePixels(tablet ? 3 : 2, PixelRatio.get());

  return (
    <View
      {...DECORATION}
      style={[SCENE_BOX, { height: tablet ? 192 : 128 }]}
      onLayout={onLayout}
    >
      {size && (
        <>
          <RoadArt width={size.width} art={art} loopMs={0} still sky={false} />
          <Rider ride="parked" fxKey={0} width={size.width} art={art} />
        </>
      )}
    </View>
  );
}
