/**
 * Keys every screen shares, as plain functions so they can be tested with
 * `node --test`.
 */
/** Where keys belong to something else: typing, or an open menu or dialog, which handles its own. */
const OWNS_KEYS = 'input, textarea, select, [role="menu"], [role="dialog"]';

/**
 * Whether a key press belongs to something else, so a screen-wide key
 * handler leaves it alone: held with Alt, Ctrl or Meta (the browser's), used
 * already by a control, or pressed while typing or in an open menu or
 * dialog. `also` adds a screen's own places, such as the Wordbook list.
 */
export function keyOwnedElsewhere(e: KeyboardEvent, also?: string): boolean {
  if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) {
    return true;
  }

  return (
    e.target instanceof Element &&
    e.target.closest(also ? `${OWNS_KEYS}, ${also}` : OWNS_KEYS) !== null
  );
}

/** The parts of a key press these rules read. */
type KeyPress = Pick<
  KeyboardEvent,
  "key" | "altKey" | "ctrlKey" | "metaKey" | "repeat"
>;

/**
 * The number key pressed, 1 to `count` (0 is the tenth), for picking an
 * answer option, an ARCADE card, a settings chip or a level check topic;
 * undefined for any other key. A number with Alt, Ctrl
 * or Meta held belongs to the browser (Cmd+1 switches tabs), and a held
 * key's repeats would pick again.
 */
export function numberKey(e: KeyPress, count: number): number | undefined {
  if (
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.repeat ||
    !/^[0-9]$/.test(e.key)
  ) {
    return undefined;
  }

  const n = e.key === "0" ? 10 : Number(e.key);

  return n <= count ? n : undefined;
}
