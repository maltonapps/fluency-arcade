const PATH = "/premium";

/** Where BACK goes with no page named, or one that isn't ours. */
const HUB = "/";

/** An address as the browser reads it; null for one it can't read. */
function readAddress(address: string, base?: string) {
  try {
    return new URL(address, base);
  } catch {
    return null;
  }
}

/** A path as the browser reads it, so "//example.com" and "/\example.com" are seen as another site. */
const readPath = (path: string) => readAddress(path, "http://site.invalid");

/**
 * Where the premium screen's BACK goes: the page its link named (`?from=`),
 * its query too. Anyone can write that parameter, so only a path on this site
 * counts, and never the premium screen itself.
 */
export function premiumBack(from: string | string[] | null | undefined) {
  if (typeof from !== "string" || !from.startsWith("/")) {
    return HUB;
  }

  const url = readPath(from);

  if (url?.host !== "site.invalid" || url.pathname === PATH) {
    return HUB;
  }

  const back = url.pathname + url.search;

  // Checked again as the link will have it: "/.//example.com" is our host's path "//example.com", another site.
  return back.startsWith("//") ? HUB : back;
}

/** The premium screen, opened from `page` (its path and query); from the screen itself, BACK stays where it was. */
export function premiumHref(page: string) {
  const url = readPath(page);
  const from =
    url?.pathname === PATH ? premiumBack(url.searchParams.get("from")) : page;

  return `${PATH}?${new URLSearchParams({ from }).toString()}`;
}

/**
 * The website's page (`site` is its address) that a link on it named for the
 * game app's premium screen to go back to; null when `from` is no address of
 * that website. Anyone can write it, so it is the one given only when its
 * scheme, host and port are the website's.
 */
export function siteBack(
  from: string | string[] | null | undefined,
  site: string,
): string | null {
  const url = typeof from === "string" ? readAddress(from) : null;

  // An address without a host has the origin "null".
  return url?.protocol.startsWith("http") &&
    url.origin === readAddress(site)?.origin
    ? url.href
    : null;
}
