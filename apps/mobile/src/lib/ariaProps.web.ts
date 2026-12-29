import type { ViewProps } from "react-native";

/** A browser's name for a button that stays pressed, which React Native's types don't have; `aria-selected` means nothing on a button. */
export const pressedProps = (on: boolean): object => ({ "aria-pressed": on });

/** A name is only read out on something with a role. */
export const groupProps = (label: string): ViewProps => ({
  role: "group",
  "aria-label": label,
});

export const imageProps = (
  label: string,
): Pick<ViewProps, "role" | "aria-label"> => ({
  role: "img",
  "aria-label": label,
});
