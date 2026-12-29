import type { ComponentProps } from "react";
import { Link } from "react-router";

/** A menu's link: to a page of this site without loading it whole, or to the game app. */
export function SiteLink({
  href,
  ...props
}: ComponentProps<"a"> & { href: string }) {
  return <Link {...props} to={href} />;
}
