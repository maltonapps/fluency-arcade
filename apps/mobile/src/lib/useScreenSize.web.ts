import { use } from "react";
import { useWindowDimensions } from "react-native";

import { PHONE_WIDTH } from "./phoneColumn.web";
import { WideScreenContext } from "./WideScreen.web";
import { wideSize } from "./wideSize";

/** The room a screen has: the window, or a phone's width in the middle of a wide one where the screen has no desktop layout. */
export function useScreenSize() {
  const window = useWindowDimensions();
  const wide = use(WideScreenContext);

  return wide || !wideSize(window.width, window.height)
    ? window
    : { ...window, width: PHONE_WIDTH };
}
