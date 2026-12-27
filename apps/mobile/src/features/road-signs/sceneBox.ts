import { useState } from "react";
import type { LayoutChangeEvent } from "react-native";

import { BORDER, colors } from "@/theme/theme";

import { SKY } from "./roadLayout";

/** A scene's size inside its top edge once laid out; null until then. */
export function useSceneSize() {
  const [size, setSize] = useState<{ width: number; height: number } | null>(
    null,
  );
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;

    setSize({ width, height: height - BORDER });
  };

  return { size, onLayout };
}

/** Left out for screen readers: what happens is said in text around it. */
export const DECORATION = {
  accessibilityElementsHidden: true,
  importantForAccessibility: "no-hide-descendants",
} as const;

/** The box the road is drawn in, in a run and at game over. */
export const SCENE_BOX = {
  overflow: "hidden",
  backgroundColor: SKY,
  borderTopWidth: BORDER,
  borderColor: colors.ink,
} as const;
