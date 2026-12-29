import type { ReactNode } from "react";
import { type StyleProp, Text, View, type ViewStyle } from "react-native";

import { useLevelWide } from "@/features/level-check/levelStyles";

import { lessonStyles, WIDE_PANEL, wideBox, wideLesson } from "./lessonStyles";

/** The heading over MEET's and TONES' tiles. */
export function LessonHeading({ children }: { children: string }) {
  const wide = useLevelWide() !== null;

  return (
    <Text
      accessibilityRole="header"
      style={[lessonStyles.heading, wide && wideLesson.heading]}
    >
      {children}
    </Text>
  );
}

/** The light panel of the drills and the end. */
export function LessonPanel({
  style,
  children,
}: {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const wide = useLevelWide();

  return (
    <View
      style={[
        lessonStyles.panel,
        wide && [wideLesson.panel, wideBox(wide, WIDE_PANEL)],
        style,
      ]}
    >
      {children}
    </View>
  );
}
