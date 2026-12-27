const PATH = "/premium";

/** Where BACK goes with no page named, or one that isn't ours. */
const HUB = "/";

/** A path as the browser reads it, so "//example.com" and "/\\example.com" are seen as another site; null for one it can't read. */
function readPath(path: string) {
  try {
    return new URL(path, "http://site.invalid");
  } catch {
    return null;
  }
}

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
