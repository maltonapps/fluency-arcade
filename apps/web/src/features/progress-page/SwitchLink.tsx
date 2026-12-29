import Link from "next/link";
import type { ComponentProps } from "react";

/** A link to the Progress page in another window or breakdown, or a word stats page at another range or games: the page stays where it is scrolled. */
export const SwitchLink = (props: ComponentProps<typeof Link>) => (
  <Link {...props} scroll={false} />
);
