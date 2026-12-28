import { createContext, type ReactNode, use } from "react";
import { useWindowDimensions } from "react-native";

import { type Wide, wideSize } from "./wideSize";

/** Whether the screen has a desktop layout: the rest stay at phone width (`useScreenSize`). */
export const WideScreenContext = createContext(false);

/** Marks a screen that has a desktop layout: it fills the window. */
export const WideScreen = ({ children }: { children: ReactNode }) => (
  <WideScreenContext value>{children}</WideScreenContext>
);

/** The desktop sizes for the window now, inside a `WideScreen`; null in one too narrow for them and on every other screen. */
export function useWide(): Wide | null {
  const { width, height } = useWindowDimensions();

  return use(WideScreenContext) ? wideSize(width, height) : null;
}
