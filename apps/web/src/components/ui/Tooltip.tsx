"use client";

import { Tooltip as Radix } from "radix-ui";
import type { ReactElement } from "react";

import { usePortalContainer } from "@fluency-arcade/web-ui/components/ui/PortalRoot.tsx";

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";

/**
 * A short label shown under an icon button on hover and on keyboard focus.
 * The button still needs its own aria-label: the tooltip is for sighted
 * players and repeats it.
 */
export function Tooltip({
  text,
  children,
}: {
  text: string;
  /** The one control the tooltip labels; it must take a ref. */
  children: ReactElement;
}) {
  const container = usePortalContainer();

  return (
    <Radix.Provider delayDuration={300}>
      <Radix.Root>
        <Radix.Trigger asChild>{children}</Radix.Trigger>
        <Radix.Portal container={container}>
          <Radix.Content
            className={u.tooltip}
            side="bottom"
            align="end"
            sideOffset={6}
            aria-hidden="true"
          >
            {text}
          </Radix.Content>
        </Radix.Portal>
      </Radix.Root>
    </Radix.Provider>
  );
}
