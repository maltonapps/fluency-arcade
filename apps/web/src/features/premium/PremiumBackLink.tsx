"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

import { useEscape } from "@fluency-arcade/web-ui/lib/useEscape.ts";

import { type BrowserHistory, cameFrom } from "./cameFrom";

const opened = (from: string) =>
  cameFrom(
    from,
    (window as Window & { navigation?: BrowserHistory }).navigation,
  );

/**
 * The premium screen's BACK, and Escape with it: back in the browser's
 * history when the screen was opened from `href`, so that page shows where it
 * was left, a scrolled list or an open Wordbook row (#1435); else a link to it.
 */
export function PremiumBackLink({
  href,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & {
  href: string;
}) {
  const router = useRouter();

  useEscape(() => {
    if (opened(href)) {
      router.back();
    } else {
      router.push(href);
    }
  });

  return (
    <Link
      {...props}
      href={href}
      onNavigate={(e) => {
        if (opened(href)) {
          e.preventDefault();
          router.back();
        }
      }}
    />
  );
}
