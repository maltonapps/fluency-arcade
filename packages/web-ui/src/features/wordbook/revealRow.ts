/** A stretch along the list's scroll box: its top and height, in px. */
interface Span {
  top: number;
  height: number;
}

/**
 * Where the list should scroll to show all of `row`, or `null` when it already
 * fits in `view` (both measured from the top of the list's content). A row
 * taller than the list shows its top, so its head stays in sight.
 */
export function revealTop(view: Span, row: Span): number | null {
  const fits =
    row.top >= view.top && row.top + row.height <= view.top + view.height;

  if (fits) {
    return null;
  }

  if (row.top < view.top || row.height > view.height) {
    return row.top;
  }

  return row.top + row.height - view.height;
}

interface ScrollBox {
  scrollTop: number;
  clientHeight: number;
  clientTop: number;
  getBoundingClientRect: () => { top: number };
  scrollTo: (to: { top: number }) => void;
}

/**
 * Scrolls the list (never the page) to show an opened row whole. `row` is the
 * row's top on screen and its full open height, which the drawer may not have
 * reached yet.
 */
export function revealRow(list: ScrollBox, row: Span) {
  const viewTop = list.getBoundingClientRect().top + list.clientTop;
  const top = revealTop(
    { top: list.scrollTop, height: list.clientHeight },
    { top: list.scrollTop + row.top - viewTop, height: row.height },
  );

  if (top !== null) {
    list.scrollTo({ top });
  }
}
