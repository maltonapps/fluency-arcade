/**
 * How the app draws a Wordbies run (round 53, `Wd53AApp`), with the web's
 * phone sizes (`wordbies.module.css` under 600px), or in a wide browser
 * window its desktop ones. Plain values and
 * functions with no React; loadable by `node --test`.
 */
import { WORDBIES } from "@fluency-arcade/core/config/game";
import { graphemes } from "@fluency-arcade/core/lib/graphemes";
import type { AppStateStatus } from "react-native";

import { ems } from "../../lib/ems.ts";
import { LEAST_FONT } from "../../lib/fitStep.ts";
import { ART } from "../../lib/pixelSteps.ts";

/** How a scene is drawn: a phone's, or on a desktop the website's (`wideLook`). Sizes are in points. */
export interface SceneLook {
  /** One art pixel, in whole points, so the sprites stay sharp. */
  art: number;
  /** Stik's left edge in the scene, and where a walk ends: Stik's front. */
  stikLeft: number;
  stop: number;
  /** The scene's ground line, where Stik and the Wordbies stand. */
  ground: number;
  /** One frame of the Wordbie sheet. */
  wordbie: { width: number; height: number };
  tag: TagLook;
  /** A tag at level 0 sits this far above its Wordbie's feet; each level lifts it one tag and a small gap. */
  tagBase: number;
  tagLift: number;
  /** The least height the board leaves it. */
  minHeight: number;
  /** A knockout's points: their type, and how far above their Wordbie. */
  points: { font: number; above: number };
  /** The WAVE band's type, before the window's step. */
  band: { title: number; line: number };
}

/**
 * A word tag's type and edges. Its word is `font` and a word's reading
 * `readingFont`, or smaller for a long word (`wholeWordFont`), never below
 * `least`. `hint` is the answer line it fills in under its prompt from half
 * its walk (#685): a little smaller, letters spaced (in ems) so they read one
 * by one, and one line, so a tag never grows past it: a long answer gets
 * smaller type (`hintFont`).
 */
interface TagLook {
  font: number;
  readingFont: number;
  least: number;
  padY: number;
  padX: number;
  edge: number;
  maxWidth: number;
  hint: { font: number; lineHeight: number; spacing: number };
}

/** A tag with a one-line prompt and its answer line, edges and all. */
const tagHeight = ({ font, hint, padY, edge }: TagLook) =>
  font * 1.15 + hint.lineHeight + 2 * padY + 2 * edge;

/** A look from its art's size, its tags, the gap between two levels of them and what else differs. */
const sceneLook = ({
  gap,
  ...look
}: Pick<
  SceneLook,
  "art" | "stikLeft" | "tag" | "minHeight" | "points" | "band"
> & { gap: number }): SceneLook => ({
  ...look,
  stop: look.stikLeft + 30 * look.art,
  ground: 14 * look.art,
  wordbie: { width: 32 * look.art, height: 40 * look.art },
  tagBase: 40 * look.art + 6,
  tagLift: tagHeight(look.tag) + gap,
});

export const PHONE_LOOK = sceneLook({
  art: ART,
  stikLeft: 8,
  tag: {
    font: 15,
    readingFont: 16,
    least: 8,
    padY: 3,
    padX: 7,
    edge: 3,
    maxWidth: 112,
    hint: { font: 14, lineHeight: 15, spacing: 0.1 },
  },
  gap: 6,
  minHeight: 60 * ART,
  points: { font: 22, above: 44 },
  band: { title: 32, line: 12 },
});

/** The website's desktop scene and its tablet's, before the window's step (`wordbies.module.css`). */
const DESKTOP = {
  art: 4,
  stikLeft: 24,
  tag: { font: 22, padY: 5, padX: 12, edge: 4, maxWidth: 250 },
  band: { title: 46, line: 17 },
  strip: { height: 170, stikLeft: 24 },
};
const TABLET = {
  art: 3,
  stikLeft: 16,
  tag: { font: 19, padY: 4, padX: 10, edge: 3, maxWidth: 174 },
  band: { title: 38, line: 12 },
  strip: { height: 160, stikLeft: 16 },
};

const wideSizes = (windowWidth: number) =>
  windowWidth < 1200 ? TABLET : DESKTOP;

/** Game over's strip of the scene in a desktop window: its height and Stik's left edge, at a phone's art size. None in one too low for it, as on the website. */
export const wideStrip = ({ width, height }: SceneSize) =>
  height < 500 ? null : wideSizes(width).strip;

/** The art pixels that stay in view: the graveyard's height, and Stik with room for a walk. */
const SPAN = { width: 240, height: 120 };

/** The least share of a walk between two Wordbies setting off, in any wave. */
const LEAST_GAP = WORDBIES.spawnFloorMs / WORDBIES.walkFloorMs;

/** Whether a scene is too narrow for Wordbies this large: one would wait for the last to walk clear (`walkedClear`), slowing the run. */
const holdsBack = (art: number, stikLeft: number, { width }: SceneSize) =>
  32 * art + WORDBIES.roomPx > LEAST_GAP * (width - stikLeft - 30 * art);

/**
 * A desktop's scene at the window's size step `s`, once it is measured: the
 * website's sizes, its art growing by whole pixels to fill a tall scene, and
 * smaller where it would slow the run, so its pace is the same in every
 * window (#1541).
 */
export function wideLook(
  s: number,
  windowWidth: number,
  scene: SceneSize,
): SceneLook {
  const { art, stikLeft, tag, band } = wideSizes(windowWidth);
  const filling = Math.floor(
    Math.min(scene.height / SPAN.height, scene.width / SPAN.width),
  );
  const line = 0.9 * tag.font * s;
  let size = Math.max(art, filling);

  while (size > ART && holdsBack(size, stikLeft, scene)) {
    size -= 1;
  }

  return sceneLook({
    art: size,
    stikLeft,
    tag: {
      font: tag.font * s,
      readingFont: LEAST_FONT,
      least: LEAST_FONT,
      padY: tag.padY * s,
      padX: tag.padX * s,
      edge: tag.edge,
      maxWidth: tag.maxWidth * s,
      hint: { font: line, lineHeight: line, spacing: 0.12 },
    },
    gap: 6 * s,
    minHeight: 60 * art,
    points: { font: 27 * s, above: 64 },
    band,
  });
}

/** The scene's size once laid out: a walk crosses its width, tags read its height. */
export type SceneSize = { width: number; height: number };

/** Where a Wordbie stands in a scene: on the ground, its walk ending at Stik. */
export const placed = ({ ground, stop, wordbie }: SceneLook) => ({
  bottom: ground,
  left: stop,
  ...wordbie,
});

/** The room a run needs to know of a scene: its walk, a Wordbie and its widest tag, so they never overlap (#1115). */
export const roomOf = (
  { stop, wordbie, tag }: SceneLook,
  scene: SceneSize,
) => ({
  walk: scene.width - stop,
  wordbie: wordbie.width,
  tag: tag.maxWidth,
});

/** The largest type size, from `most` down to the smallest a tag uses, at which a line `width` ems wide fits the tag's room: inside its padding and edges. */
const fitFont = (
  width: number,
  most: number,
  { maxWidth, padX, edge, least }: TagLook,
) =>
  Math.max(
    least,
    Math.min(most, Math.floor((maxWidth - 2 * (padX + edge)) / width)),
  );

/** How wide `masked` draws at `font`, its letter spacing included. */
export const hintWidth = (masked: string, font: number, { hint }: TagLook) =>
  graphemes(masked).reduce((w, g) => w + (ems(g) + hint.spacing) * font, 0);

/** The type size `masked` fits the tag's line at: the full size, or smaller for a long answer. */
export const hintFont = (masked: string, tag: TagLook) =>
  fitFont(hintWidth(masked, 1, tag), tag.hint.font, tag);

/** The parts of `text` no line may end inside: its words, cut after a hyphen. A Japanese or Chinese character counts as a space, as a line may end on either side of it. */
const unbroken = (text: string) =>
  text
    .replaceAll(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu, " ")
    .split(/\s|(?<=-)/);

/** The type size a tag's text or reading draws at: `most`, or smaller when its longest word is wider than the tag's room, so no word splits between its letters (#1417). */
export const wholeWordFont = (text: string, most: number, tag: TagLook) =>
  fitFont(
    Math.max(
      ...unbroken(text).map((word) =>
        graphemes(word).reduce((w, g) => w + ems(g), 0),
      ),
    ),
    most,
    tag,
  );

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
export function tagBottom(
  level: number,
  sceneHeight: number,
  { ground, tag, tagBase, tagLift }: SceneLook,
): number {
  const up = tagBase + level * tagLift;
  // The highest a tag fits in the scene, its shadow included.
  const top = sceneHeight - ground - tagHeight(tag) - 4;

  // Stepping down, never below the scene's bottom edge.
  return up <= top
    ? up
    : Math.max(-ground, Math.min(tagBase, top) - level * tagLift);
}

/** The run's action when the app goes to the background (or a system sheet covers it) or comes back. */
export const runPauseAction = (status: AppStateStatus, at: number) =>
  ({ type: status === "active" ? "resume" : "pause", at }) as const;
