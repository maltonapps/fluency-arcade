/** What it reads of the browser's Navigation API, which TypeScript doesn't know yet. */
export type BrowserHistory = {
  entries: () => { url: string | null }[];
  currentEntry: { index: number } | null;
};

/**
 * Whether the browser's history entry before this one is `page` (a path, its
 * query aside), so going back returns to it as it was left: its scroll place
 * and its open rows. False in a browser without the Navigation API.
 */
export function cameFrom(page: string, history: BrowserHistory | undefined) {
  const at = history?.currentEntry?.index ?? 0;
  const url = at > 0 ? history?.entries().at(at - 1)?.url : null;

  return url ? new URL(url).pathname === new URL(page, url).pathname : false;
}
