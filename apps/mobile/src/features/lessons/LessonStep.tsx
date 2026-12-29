import type { ReactNode } from "react";
import { ScrollView, useWindowDimensions, View } from "react-native";

import { WideScroll } from "@/components/WideScroll";
import { useWide } from "@/lib/WideScreen";

import {
  lessonLayout,
  LOW_WINDOW,
  wideColumn,
  wideLayout,
} from "./lessonLayout";

/** How far a desktop's step reaches up, for the focus corners of what is at its top. */
const WIDE_ABOVE = 16;

/** One of a lesson's steps: what scrolls, over its buttons (`foot`), which stay at a phone's foot. On a desktop they follow it, in one column in the middle, as on the website. */
export function LessonStep({
  foot,
  children,
}: {
  foot?: ReactNode;
  children: ReactNode;
}) {
  const wide = useWide();
  const { height } = useWindowDimensions();

  if (wide) {
    return (
      <WideScroll
        wide={wide}
        above={WIDE_ABOVE}
        style={[wideLayout.body, height >= LOW_WINDOW && wideLayout.middle]}
      >
        <View style={wideColumn(wide)}>{children}</View>
        {foot && <View style={wideLayout.foot}>{foot}</View>}
      </WideScroll>
    );
  }

  return (
    <>
      <ScrollView
        style={lessonLayout.scroll}
        contentContainerStyle={lessonLayout.body}
      >
        {children}
      </ScrollView>
      {foot && <View style={lessonLayout.foot}>{foot}</View>}
    </>
  );
}
