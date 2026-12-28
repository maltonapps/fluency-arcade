import type { ReactNode } from "react";
import { ScrollView, type StyleProp, type ViewStyle } from "react-native";

import { useWide } from "@/lib/WideScreen";

import { levelStyles, useLevelWide, wideLevel } from "./levelStyles";

/** A step under the level check's bar or the script lesson's (whose `style` it is on a phone), scrolled where the screen is too short for it; in the middle of a desktop's. */
export function StepScroll({
  style = levelStyles.main,
  children,
}: {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const framed = useWide() !== null;
  const wide = useLevelWide() !== null;

  return (
    <ScrollView
      style={framed && levelStyles.wideScroll}
      contentContainerStyle={[
        style,
        framed && levelStyles.wideMain,
        wide && wideLevel.main,
      ]}
    >
      {children}
    </ScrollView>
  );
}
