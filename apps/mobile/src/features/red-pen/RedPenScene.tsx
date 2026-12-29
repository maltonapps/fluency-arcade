import type { RedPenState } from "@fluency-arcade/core/features/red-pen/redPenRun";
import {
  type ComponentRef,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { PixelRatio, StyleSheet, View } from "react-native";

import { useScreenSize } from "@/lib/useScreenSize";
import { useTablet } from "@/lib/useTablet";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors } from "@/theme/theme";

import { type BoardLayout, boardLayout, sceneMin } from "./boardLayout";
import { Classroom } from "./Classroom";
import { Teacher } from "./Teacher";

/**
 * The classroom (#1453, the web's `RedPenScene`): a cream wall with a
 * window and a clock, lilac floorboards, the chalkboard (`children`, given
 * the scene's layout) and Stik in front of its corner with a red pen as
 * tall as he is. The board holds everything that is read.
 */
export function RedPenScene({
  state,
  children,
}: {
  state: RedPenState;
  children: (layout: BoardLayout) => ReactNode;
}) {
  const tablet = useTablet();
  const wide = useWide();
  const { height: screenHeight } = useScreenSize();
  const [size, setSize] = useState<{ width: number; height: number } | null>(
    null,
  );
  const scene = useRef<ComponentRef<typeof View>>(null);
  const measured = (width: number, height: number) =>
    setSize({ width, height: height - BORDER });
  const screen = {
    screenHeight,
    // The website's art is whole pixels of the page, whatever the browser's zoom.
    scale: wide ? 1 : PixelRatio.get(),
    tablet,
    upright: wide?.upright,
  };
  const layout = size && boardLayout({ ...size, ...screen });

  // Before the first frame, so the scene never opens empty; `onLayout` keeps it right after.
  useLayoutEffect(() => {
    scene.current?.measure((_x, _y, width, height) => measured(width, height));
  }, []);

  return (
    <View
      ref={scene}
      style={[
        styles.scene,
        // The website's least counts its edge, so a laptop's short window needs no scrolling.
        { minHeight: sceneMin(screen) + (wide ? 0 : BORDER) },
      ]}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;

        measured(width, height);
      }}
    >
      {size && layout && (
        <>
          <Classroom
            width={size.width}
            art={layout.art}
            floor={layout.floor}
            wall={layout.wall}
            beside={layout.beside}
          />
          {children(layout)}
          {layout.stik && <Teacher state={state} layout={layout} />}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // As tall as the board at least: a short screen scrolls, never cuts the sentence off.
  scene: {
    flexGrow: 1,
    flexShrink: 0,
    flexBasis: 0,
    overflow: "hidden",
    backgroundColor: colors.accentPale,
    borderTopWidth: BORDER,
    borderColor: colors.ink,
  },
});
