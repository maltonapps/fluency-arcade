/** The tile the keys go to once `tile` is placed: the next of the bank's `count` still to place, else the first; undefined when all are, for CHECK. */
export function nextTile(
  count: number,
  placed: readonly number[],
  tile: number,
): number | undefined {
  const free = [...Array(count).keys()].filter((i) => !placed.includes(i));

  return free.find((i) => i > tile) ?? free[0];
}
