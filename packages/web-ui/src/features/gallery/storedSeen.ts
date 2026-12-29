/** The string stored under `key` (`seenKey`), for `parseSeen`; null when none or storage is blocked. */
export function storedSeen(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Remembers this visit's paint under `key`. */
export function writeSeen(key: string, text: string): void {
  try {
    window.localStorage.setItem(key, text);
  } catch {
    // Blocked storage: every visit draws the pictures at once, as a first visit does.
  }
}
