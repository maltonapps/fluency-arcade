import { RESET_PARAMS } from "./resetReturn.ts";

/** One-time parameters a page reads once and takes out: a provider link's result and a reset link's return. */
const ONE_TIME = new Set([
  "link",
  "error",
  "error_description",
  ...RESET_PARAMS,
]);

/**
 * Where a provider's sign-in comes back to: the page's whole address, its
 * query too (a scene's or a game over's deck, #1255), less the one-time
 * parameters, which would show their line or panel again.
 */
export function signInReturn(url: URL): string {
  const params = new URLSearchParams(url.search);
  const once = [...params.keys()].filter((key) => ONE_TIME.has(key));

  if (once.length === 0) {
    return url.pathname + url.search;
  }

  for (const key of once) {
    params.delete(key);
  }

  const search = params.toString();

  return search ? `${url.pathname}?${search}` : url.pathname;
}
