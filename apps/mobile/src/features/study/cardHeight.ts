/**
 * A flashcard's height on a desktop (#1540): plain values and a function
 * with no React; loadable by `node --test`.
 */
import type { Wide } from "../../lib/wideSize.ts";

/** The website's card, and the lowest it gets, its smallest on a phone. */
const CARD = { most: 420, least: 220 };

/** The page's margins, its bar, the progress steps and the ratings, with the spaces between them. */
export const REST = 28 + 44 + 22 + 10 + 22 + 26 + 78 + 32;

/** The card's height before the step: what the rest of the page leaves of a window `height` tall, so the ratings are on it too. */
export const cardHeight = ({ s }: Wide, height: number): number =>
  Math.max(CARD.least, Math.min(height / s - REST, CARD.most));
