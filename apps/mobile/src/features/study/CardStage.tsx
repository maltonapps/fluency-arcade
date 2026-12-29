import type { ReactNode } from "react";
import { useWindowDimensions, View } from "react-native";

import { WideScroll } from "@/components/WideScroll";

import { cardHeight } from "./cardHeight";
import { cardStyles, wideCardStyles } from "./cardStyles";
import { useSessionWide } from "./useSessionWide";

/** A desktop card's size: as tall as the page leaves it room for. */
export function useWideCard() {
  const { height } = useWindowDimensions();
  const wide = useSessionWide();

  return wide && { minHeight: cardHeight(wide, height) };
}

/** What a card and its buttons stand in: the page on a phone, and the middle of a desktop's. */
export function CardStage({ children }: { children: ReactNode }) {
  const wide = useSessionWide();

  return wide ? (
    <WideScroll wide={wide} style={wideCardStyles.stage}>
      {children}
    </WideScroll>
  ) : (
    <View style={cardStyles.stage}>{children}</View>
  );
}
