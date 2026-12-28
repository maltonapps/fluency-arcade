"use client";

import { ToggleGroup as Radix } from "radix-ui";
import { type ReactNode, useEffect, useRef } from "react";

import { playPressSound } from "@fluency-arcade/web-ui/features/sound/sound.ts";

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";

/**
 * Joined buttons with exactly one chosen, like radio buttons: the arrow keys
 * move along them and the option they land on is chosen. They stop at the
 * ends, and the chosen option can't be switched off. Every change of the
 * chosen option, from inside or outside (the minigame cards' ← → keys),
 * plays the toggle UI sound.
 */
export function ToggleGroup<T extends string>({
  label,
  options,
  value,
  onValueChange,
  orientation = "horizontal",
  className,
  optionClassName,
  isDisabled,
  renderOption,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onValueChange: (value: T) => void;
  /** Which way the options run; the arrow keys follow it. */
  orientation?: "horizontal" | "vertical";
  /** Layout for the group, such as separate tiles instead of joined boxes. */
  className?: string;
  /** A class per option, such as its colour when chosen. */
  optionClassName?: (option: T) => string;
  /** Options that can't be chosen now; the arrow keys skip them. */
  isDisabled?: (option: T) => boolean;
  renderOption: (option: T, index: number) => ReactNode;
}) {
  const shown = useRef(value);

  useEffect(() => {
    if (shown.current === value) {
      return;
    }

    shown.current = value;
    playPressSound("toggle");
  }, [value]);

  return (
    <Radix.Root
      type="single"
      orientation={orientation}
      loop={false}
      aria-label={label}
      value={value}
      // An empty value means the chosen option was clicked again: keep it.
      onValueChange={(v) => {
        const picked = options.find((o) => o === v);

        if (picked) {
          onValueChange(picked);
        }
      }}
      className={`${u.toggleGroup} ${className ?? ""}`}
    >
      {options.map((option, i) => (
        <Radix.Item
          key={option}
          value={option}
          className={`${u.toggleItem} ${optionClassName?.(option) ?? ""}`}
          disabled={isDisabled?.(option)}
          onFocus={() => onValueChange(option)}
        >
          {renderOption(option, i)}
        </Radix.Item>
      ))}
    </Radix.Root>
  );
}
