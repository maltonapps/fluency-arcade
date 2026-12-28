import { useWide } from "./WideScreen";

/** Whether controls show their keys: on a desktop layout with a mouse only, as a touch screen has no keys to point at. */
export const useKeysShown = () =>
  useWide() !== null && !window.matchMedia("(hover: none)").matches;
