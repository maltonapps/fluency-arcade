const PATH = "/premium";

/** Where BACK goes with no page named, or one that isn't ours. */
const HUB = "/";

/**
 * Where the premium screen's BACK goes: the page its link named (`?from=`),
 * its query too. Anyone can write that parameter, so only a path on this site
 * counts, and never the premium screen itself.
 */
export function premiumBack(from: string | string[] | null | undefined) {
  if (typeof from !== "string" || !from.startsWith("/")) {
    return HUB;
  }

  // The browser's own reading, so "//example.com" and "/\example.com" are seen as another site.
  const url = URL.parse(from, "http://site.invalid");

  if (url?.host !== "site.invalid" || url.pathname === PATH) {
    return HUB;
  }

  return url.pathname + url.search;
}

/** The premium screen, opened from `page` (its path and query); from the screen itself, BACK stays where it was. */
export function premiumHref(page: string) {
  const url = URL.parse(page, "http://site.invalid");
  const from =
    url?.pathname === PATH ? premiumBack(url.searchParams.get("from")) : page;

  return `${PATH}?${new URLSearchParams({ from }).toString()}`;
}
