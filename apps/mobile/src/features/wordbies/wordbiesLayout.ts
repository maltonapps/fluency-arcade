/**
 * How the app draws a Wordbies run (round 53, `Wd53AApp`), with the web's
 * phone sizes (`wordbies.module.css` under 600px). Plain values and
 * functions with no React; loadable by `node --test`.
 */
import { graphemes } from "@fluency-arcade/core/lib/graphemes";
import type { AppStateStatus } from "react-native";

import { ems } from "../../lib/ems.ts";
import { ART } from "../../lib/pixelSteps.ts";

/** Stik's left edge in the scene, and where a walk ends: Stik's front. */
export const STIK_LEFT = 8;
export const STOP = STIK_LEFT + 30 * ART;

/** The scene's ground line, where Stik and the Wordbies stand. */
export const GROUND = 14 * ART;

/** One frame of the Wordbie sheet, in points. */
export const WORDBIE_SIZE = { width: 32 * ART, height: 40 * ART };

/**
 * A word tag's type and edges. Its word is `font` and a word's reading
 * `readingFont`, or smaller for a long word (`wholeWordFont`).
 */
export const TAG = {
  font: 15,
  readingFont: 16,
  padY: 3,
  padX: 7,
  edge: 3,
  maxWidth: 112,
};

/**
 * The answer line a tag fills in under its prompt from half its walk (#685):
 * a little smaller, letters spaced (`spacing`, in ems) so they read one by
 * one, and always one line, so a tag never grows past it: a long answer gets
 * smaller type (`hintFont`), never below `minFont`.
 */
export const HINT = {
  font: Math.round(TAG.font * 0.9),
  minFont: 8,
  lineHeight: Math.round(TAG.font * 0.9) + 1,
  spacing: 0.1,
};

/** The tag's room for a line, inside its padding and edges. */
const TAG_ROOM = TAG.maxWidth - 2 * (TAG.padX + TAG.edge);

/** The largest type size, from `most` down to the smallest a tag uses, at which a line `width` ems wide fits the tag's room. */
const fitFont = (width: number, most: number) =>
  Math.max(HINT.minFont, Math.min(most, Math.floor(TAG_ROOM / width)));

/** How wide `masked` draws at `font`, its letter spacing included. */
export const hintWidth = (masked: string, font: number) =>
  graphemes(masked).reduce((w, g) => w + (ems(g) + HINT.spacing) * font, 0);

/** The type size `masked` fits the tag's line at: the full size, or smaller for a long answer. */
export const hintFont = (masked: string) =>
  fitFont(hintWidth(masked, 1), HINT.font);

/** The parts of `text` no line may end inside: its words, cut after a hyphen. A Japanese or Chinese character counts as a space, as a line may end on either side of it. */
const unbroken = (text: string) =>
  text
    .replaceAll(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu, " ")
    .split(/\s|(?<=-)/);

/** The type size a tag's text or reading draws at: `most`, or smaller when its longest word is wider than the tag's room, so no word splits between its letters (#1417). */
export const wholeWordFont = (text: string, most: number) =>
  fitFont(
    Math.max(
      ...unbroken(text).map((word) =>
        graphemes(word).reduce((w, g) => w + ems(g), 0),
      ),
    ),
    most,
  );

/** A tag with a one-line prompt and its answer line, edges and all. */
const TAG_HEIGHT =
  TAG.font * 1.15 + HINT.lineHeight + 2 * TAG.padY + 2 * TAG.edge;

/** A tag at level 0 sits this far above its Wordbie's feet; each level lifts it one tag and a small gap. */
export const TAG_BASE = WORDBIE_SIZE.height + 6;
export const TAG_LIFT = TAG_HEIGHT + 6;

/** A walk's frames on the sprite sheet take this long each; the Wordbie steps forward once a frame. */
const WALK_FRAME_MS = 160;

/** The steps of a walk lasting `walkMs`: one a walk frame. */
export const walkSteps = (walkMs: number) => Math.round(walkMs / WALK_FRAME_MS);

/**
 * How far above its Wordbie's feet a tag at `level` sits, in a scene
 * `sceneHeight` tall: a level higher for each, so close neighbours' tags
 * don't cover each other. With the keyboard up the scene may have no room
 * above for that level, so it steps as far down over its own Wordbie
 * instead, staying in the scene and clear of its neighbour's tag. In a
 * scene too short even for level 0 (a 320 x 568 phone) level 0 comes down
 * over its Wordbie's head, to the scene's top, and each level steps down
 * from there.
 */
export function tagBottom(level: number, sceneHeight: number): number {
  const up = TAG_BASE + level * TAG_LIFT;
  // The highest a tag fits in the scene, its shadow included.
  const top = sceneHeight - GROUND - TAG_HEIGHT - 4;

  // Stepping down, never below the scene's bottom edge.
  return up <= top
    ? up
    : Math.max(-GROUND, Math.min(TAG_BASE, top) - level * TAG_LIFT);
}

/** The run's action when the app goes to the background (or a system sheet covers it) or comes back. */
export const runPauseAction = (status: AppStateStatus, at: number) =>
  ({ type: status === "active" ? "resume" : "pause", at }) as const;
