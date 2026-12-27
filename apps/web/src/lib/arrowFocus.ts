/**
 * Where an arrow key moves focus: to the nearest control in its direction, by
 * where controls sit on screen, so a grid still works when CSS reflows it on
 * a phone. No React, no DOM; `useArrowFocus` reads the boxes.
 */

/** A box on screen, as `getBoundingClientRect` gives it. */
interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** One step on screen, [x, y], each -1, 0 or 1. */
type Step = readonly [number, number];

const STEPS: Partial<Record<string, Step>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const centre = (b: Box) => ({
  x: b.left + b.width / 2,
  y: b.top + b.height / 2,
});

/**
 * The item an arrow key moves to from the box `here`: the nearest of the
 * others in its direction, measured between centres; undefined at the edge or
 * for any other key. Sideways moves skip items further above or below than
 * beside, so a row change needs Up or Down. Of items as near as each other to
 * the pixel, the first: a layout's part pixels never choose between them.
 */
export function arrowTarget<T>(
  key: string,
  here: Box,
  others: readonly { item: T; box: Box }[],
): T | undefined {
  const step = STEPS[key];

  if (!step) {
    return undefined;
  }

  const [sx, sy] = step;
  const from = centre(here);

  const ahead = others
    .map(({ item, box }) => {
      const to = centre(box);

      return { item, dx: to.x - from.x, dy: to.y - from.y };
    })
    .filter(({ dx, dy }) =>
      sx !== 0
        ? Math.sign(dx) === sx && Math.abs(dy) < Math.abs(dx)
        : Math.sign(dy) === sy,
    )
    .map(({ item, dx, dy }) => ({ item, distance: Math.hypot(dx, dy) }));
  const nearest = Math.min(...ahead.map(({ distance }) => distance));

  return ahead.find(({ distance }) => distance < nearest + 1)?.item;
}
