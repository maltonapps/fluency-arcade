"use client";

import Link, { useLinkStatus } from "next/link";
import type { ComponentProps, MouseEvent } from "react";

import { buttonClass } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import { playPressSound } from "@fluency-arcade/web-ui/features/sound/sound.ts";

/** Marks a Wordbook link whose page is loading, so the list dims (`.book:has([data-pending])`). */
function LinkPending() {
  const { pending } = useLinkStatus();

  return pending ? <span data-pending hidden /> : null;
}

/**
 * A link to another place in the Wordbook, in a button's look: the page
 * keeps its scroll, a press plays the click UI sound, and while the page it
 * leads to loads, the list dims. At either end of the pager it is
 * aria-disabled rather than gone, so keyboard focus stays on it.
 */
export function WordbookLink({
  className,
  onClick,
  children,
  ...props
}: Omit<ComponentProps<typeof Link>, "scroll">) {
  const disabled =
    props["aria-disabled"] === true || props["aria-disabled"] === "true";
  const press = (e: MouseEvent<HTMLAnchorElement>) => {
    if (disabled) {
      e.preventDefault();

      return;
    }

    onClick?.(e);
    playPressSound("click");
  };

  return (
    <Link
      {...props}
      scroll={false}
      className={buttonClass(className)}
      onClick={press}
    >
      {children}
      <LinkPending />
    </Link>
  );
}
