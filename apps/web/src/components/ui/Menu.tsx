"use client";

import { DropdownMenu as Radix } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";

import { usePortalContainer } from "@fluency-arcade/web-ui/components/ui/PortalRoot.tsx";
import { playPressSound } from "@fluency-arcade/web-ui/features/sound/sound.ts";

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";

/**
 * A button that opens a menu under it. Arrow keys move through the items,
 * Enter picks one, Escape or a click outside closes it and focus goes back
 * to the button.
 */
export function Menu({
  trigger,
  label,
  describedBy,
  align,
  open,
  onOpenChange,
  className,
  children,
}: {
  /** The opening button, usually a Button; it gets the menu's aria wiring. */
  trigger: ReactNode;
  /** The menu's accessible name. */
  label: string;
  /** Id of a line inside the menu that describes it, read with its name. */
  describedBy?: string;
  /** Which edge of the button the menu lines up with. */
  align: "start" | "end";
  /** Set both to control it; otherwise the menu keeps its own open state. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Width, padding and gap for this menu. */
  className?: string;
  children: ReactNode;
}) {
  const container = usePortalContainer();

  return (
    <Radix.Root open={open} onOpenChange={onOpenChange} modal={false}>
      <Radix.Trigger
        asChild
        // Radix opens on these keys and cancels the button's click, so the
        // trigger Button can't click for them; a pointer press clicks through it.
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
            playPressSound("click");
          }
        }}
      >
        {trigger}
      </Radix.Trigger>
      <Radix.Portal container={container}>
        <Radix.Content
          aria-label={label}
          aria-describedby={describedBy}
          align={align}
          sideOffset={12}
          collisionPadding={16}
          className={`${u.panel} ${u.menu} ${className ?? ""}`}
        >
          {children}
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}

/** Picking an item plays the click UI sound; a disabled item can't be picked. */
function clickOnSelect(onSelect: ((e: Event) => void) | undefined) {
  return (e: Event) => {
    onSelect?.(e);
    playPressSound("click");
  };
}

/** One thing to pick. With asChild, it styles a Link or Button as the item. */
export function MenuItem({
  className,
  onSelect,
  ...props
}: ComponentProps<typeof Radix.Item>) {
  return (
    <Radix.Item
      className={`${u.menuItem} ${className ?? ""}`}
      onSelect={clickOnSelect(onSelect)}
      {...props}
    />
  );
}

/**
 * A setting that is on or off (`menuitemcheckbox`), like the account menu's
 * SOUND. Picking it leaves the menu open, so the player sees it change; it
 * plays no click of its own (turning sound on beeps).
 */
export function MenuCheckboxItem({
  className,
  onSelect,
  ...props
}: ComponentProps<typeof Radix.CheckboxItem>) {
  return (
    <Radix.CheckboxItem
      className={`${u.menuItem} ${className ?? ""}`}
      onSelect={(e) => {
        e.preventDefault();
        onSelect?.(e);
      }}
      {...props}
    />
  );
}
