import { onePress } from "./onePress";

/** As on a phone (`useSettledPress.ts`), but a browser counts a double-click's clicks, so a quick single press or key is never lost. */
export const useSettledPress = (_step: unknown) => onePress;
