/** A signed-out player's own screens. */
const SIGNED_OUT = ["/start", "/sign-in"];

/**
 * The page a sign-in goes back to, from the address the app was opened at;
 * null for the first screen, a signed-out player's own ones, and an address
 * that would be read as another site's.
 */
export const pageToReturnTo = ({
  pathname,
  search,
}: Pick<Location, "pathname" | "search">): string | null =>
  pathname === "/" || pathname.startsWith("//") || SIGNED_OUT.includes(pathname)
    ? null
    : `${pathname}${search}`;
