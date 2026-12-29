import type { ViewProps } from "react-native";

/** A button that stays pressed (a tile tapped as known), as a phone's screen reader says it. */
export const pressedProps = (on: boolean): ViewProps => ({
  "aria-selected": on,
});

/** The name of a group of controls. */
export const groupProps = (label: string): ViewProps => ({
  accessibilityLabel: label,
});
