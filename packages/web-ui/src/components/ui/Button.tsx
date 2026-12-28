import type { ComponentProps } from "react";

import { playPressSound } from "../../features/sound/sound.ts";

import u from "./ui.module.css";

type Variant =
  /** Yellow, ink border and an offset shadow; presses in when clicked. */
  | { variant: "primary" }
  /** A line box in the colours of the surface it sits on. */
  | { variant: "outlined" }
  /** A square glyph button; the aria-label is its only name. */
  | { variant: "icon"; "aria-label": string }
  /** No look of its own beyond the focus ring: the caller styles it whole. */
  | { variant?: undefined };

export type ButtonProps = Omit<ComponentProps<"button">, "type"> & {
  /** Only a form's submit button sets this; everything else is an action. */
  type?: "button" | "submit";
  /** No click on press: a Choice button (the answer's duel sound plays) and the sound button. */
  silent?: boolean;
  /** A yellow button's menu size (48px high); without it the caller's class sets the size. */
  size?: "menu";
} & Variant;

/**
 * A button's classes, for a link that looks like one (a way back to the
 * title screen next to real buttons) and for Button itself.
 */
export function buttonClass(
  className?: string,
  variant?: ButtonProps["variant"],
  size?: ButtonProps["size"],
) {
  return `${u.button} ${variant ? u[variant] : ""} ${size ? u.menuSize : ""} ${className ?? ""}`;
}

/**
 * The one button every screen uses. Size and place come from the caller's
 * class. A press plays the click UI sound, unless it is silent or
 * aria-disabled (a disabled button gets no click event at all).
 */
export function Button({
  variant,
  size,
  type = "button",
  className,
  silent,
  onClick,
  ...props
}: ButtonProps) {
  const disabled =
    props["aria-disabled"] === true || props["aria-disabled"] === "true";

  return (
    <button
      type={type}
      className={buttonClass(className, variant, size)}
      onClick={(e) => {
        onClick?.(e);

        if (!silent && !disabled) {
          playPressSound("click");
        }
      }}
      {...props}
    />
  );
}
