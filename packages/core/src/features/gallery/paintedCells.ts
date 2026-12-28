/**
 * How a picture fills (#1292): the share of a topic's words that are SOLID
 * is painted, the share met beyond that is sketched in pencil, and the rest
 * of the canvas is blank, all in the picture's paint order.
 */
import type { Topic } from "../../packs/topics.ts";
import { paintOrder, type PaintPixel } from "./paintOrder.ts";
import { PICTURE_SIZE } from "./pictures.ts";

const PIXELS = PICTURE_SIZE * PICTURE_SIZE;

/** A topic's words: all its askable ones, those met (answered outside Typing race) and those painted (SOLID now, so met too). */
export interface TopicWords {
  words: number;
  met: number;
  painted: number;
}

/** Where a picture's paint and pencil end, in pixels of its paint order: the first `painted` are in colour, those up to `sketched` in pencil. */
export interface PaintCutOffs {
  painted: number;
  sketched: number;
}

/**
 * The two cut-offs for a topic's words. Each is the words' share of the
 * pixels, rounded down, so the picture is finished only when every word is
 * SOLID and fully sketched only when every word is met; and at least one
 * pixel, so the first word shows however many the topic has.
 */
export function paintCutOffs({
  words,
  met,
  painted,
}: TopicWords): PaintCutOffs {
  if (words <= 0) {
    return { painted: 0, sketched: 0 };
  }

  const share = (n: number) => Math.floor((PIXELS * n) / words);
  const paint = painted > 0 ? Math.max(1, share(painted)) : 0;
  // A met word that isn't SOLID shows as pencil past the paint.
  const pencil = Math.max(share(met), paint + (met > painted ? 1 : 0));
  // The last pixel waits for the last word.
  const sketched = met < words ? Math.min(pencil, PIXELS - 1) : pencil;

  return { painted: paint, sketched: Math.max(sketched, paint) };
}

export type CellState = "painted" | "sketched" | "blank";

/** How far along a state is: a pixel is new when its state is further along than at the last visit. */
const STEP: Record<CellState, number> = { blank: 0, sketched: 1, painted: 2 };

const stateAt = (i: number, at: PaintCutOffs): CellState =>
  i < at.painted ? "painted" : i < at.sketched ? "sketched" : "blank";

/**
 * A pixel as the gallery draws it: its state now and at the last visit
 * (`was`), and its place among the pixels new since then (they draw in one
 * at a time, in this order, over what they were); null when it isn't new.
 */
export interface PaintedCell extends PaintPixel {
  state: CellState;
  was: CellState;
  newAt: number | null;
}

/**
 * The topic's picture at `now`, pixel by pixel in paint order. A pixel is
 * new when it is painted or sketched beyond `seen`, the cut-offs of the last
 * visit; with no last visit (null) nothing is. A pixel back in pencil
 * because its word left SOLID isn't new.
 */
export function paintedCells(
  topic: Topic,
  now: PaintCutOffs,
  seen: PaintCutOffs | null,
): PaintedCell[] {
  let fresh = 0;

  return paintOrder(topic).map((pixel, i) => {
    const state = stateAt(i, now);
    const was = seen ? stateAt(i, seen) : state;

    return {
      ...pixel,
      state,
      was,
      newAt: STEP[state] > STEP[was] ? fresh++ : null,
    };
  });
}

/** How many of a picture's pixels are new since the last visit, its `+n`. */
export const freshCount = (cells: readonly PaintedCell[]): number =>
  cells.filter((cell) => cell.newAt !== null).length;

/** A pixel in the one state it shows. */
export type ShownCell = PaintPixel & { state: CellState };

/** The picture once its first `arrived` new pixels have drawn in; the later ones still show as at the last visit. */
export const shownCells = (
  cells: readonly PaintedCell[],
  arrived: number,
): ShownCell[] =>
  cells.map(({ x, y, colour, state, was, newAt }) => ({
    x,
    y,
    colour,
    state: newAt === null || newAt < arrived ? state : was,
  }));

/** A topic's words by how they show: the opened picture's three counts. */
export const wordStates = ({
  words,
  met,
  painted,
}: TopicWords): Record<CellState, number> => ({
  painted,
  sketched: met - painted,
  blank: words - met,
});

/** A finished picture: every word of its topic is painted. */
export const isFinished = ({ words, painted }: TopicWords): boolean =>
  words > 0 && painted === words;
