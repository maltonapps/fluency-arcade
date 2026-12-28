import type { ReactNode } from "react";

import type { Wide, WideFrame } from "./wideSize";

/** Marks a screen that has a desktop layout, for a browser (`WideScreen.web.tsx`); nothing on a phone. */
export const WideScreen = ({
  children,
}: {
  frame?: WideFrame;
  children: ReactNode;
}) => children;

/** The desktop sizes inside a `WideScreen` in a browser window with room for them; always null in the phone app, a tablet's included. */
export const useWide = (): Wide | null => null;
