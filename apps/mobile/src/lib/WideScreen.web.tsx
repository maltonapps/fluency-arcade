import { createContext, type ReactNode, use } from "react";
import { useWindowDimensions } from "react-native";

import { type Wide, type WideFrame, wideSize } from "./wideSize";

/** The page frame of a screen with a desktop layout; null for the rest, which stay at phone width (`useScreenSize`). */
export const WideScreenContext = createContext<WideFrame | null>(null);

/** Marks a screen that has a desktop layout: it fills the window, in the website's `frame` for it. */
export const WideScreen = ({
  frame = "game",
  children,
}: {
  frame?: WideFrame;
  children: ReactNode;
}) => <WideScreenContext value={frame}>{children}</WideScreenContext>;

/** The desktop sizes for the window now, inside a `WideScreen`; null in one too narrow for them and on every other screen. */
export function useWide(): Wide | null {
  const { width, height } = useWindowDimensions();
  const frame = use(WideScreenContext);

  return frame && wideSize(width, height, frame);
}
