import Link from "next/link";
import type { ComponentProps } from "react";

/** A link to the Progress page in another window or breakdown: the page stays where it is scrolled. */
export const SwitchLink = (props: ComponentProps<typeof Link>) => (
  <Link {...props} scroll={false} />
);
