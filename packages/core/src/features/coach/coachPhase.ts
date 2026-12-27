/**
 * The coach bubble's chat-style arrival (design round 33), shared by the web
 * app and the mobile app: its phases and how long each lasts. Relative
 * imports keep it loadable by `node --test`.
 */
import { COACH } from "../../config/game.ts";
import { graphemes } from "../../lib/graphemes.ts";
import type { CoachPart } from "./coachParts.ts";

/**
 * Where the coach bubble is in its arrival: `dots` while the tip loads,
 * `hold` once it is there but the dots haven't been up long enough, `open`
 * while the bubble grows, `typing` while the tip types in and the button
 * fades up, `done` once the whole message shows.
 */
export type CoachPhase = "dots" | "hold" | "open" | "typing" | "done";

/** How long the tip takes to type in: a fixed rate per character, capped for a long tip. */
export const charMs = (chars: number) =>
  Math.min(COACH.charMs, COACH.typeMaxMs / Math.max(1, chars));

/**
 * Where an arrival starts: the dots while the tip loads, else `hold`, which
 * still shows the dots. A tip there on the first render starts at `hold` too,
 * so the web's server HTML keeps the dots until hydration and the bubble
 * opens once.
 */
export const firstPhase = (key: string | null): CoachPhase =>
  key ? "hold" : "dots";

/**
 * The phase after a timed one and how long until it: `dotsMs` is how long
 * the dots have been up while the tip loaded, or null when it was there on
 * the first render, which opens at once. With `still` (reduced motion) the
 * dots keep their minimum time, then the whole tip shows at once.
 */
export function phaseStep(
  phase: Exclude<CoachPhase, "dots" | "done">,
  {
    still,
    chars,
    dotsMs,
  }: { still: boolean; chars: number; dotsMs: number | null },
): [next: CoachPhase, waitMs: number] {
  switch (phase) {
    case "hold":
      return [
        still ? "done" : "open",
        dotsMs === null ? 0 : Math.max(0, COACH.dotsMinMs - dotsMs),
      ];
    case "open":
      return [still ? "done" : "typing", still ? 0 : COACH.openMs];
    case "typing":
      return [
        "done",
        chars * charMs(chars) + COACH.buttonDelayMs + COACH.buttonMs,
      ];
  }
}

/** How many of a tip's `chars` characters show `elapsedMs` into typing: the first at once, then one each `charMs`. */
export const typedChars = (elapsedMs: number, chars: number) =>
  Math.min(chars, Math.floor(elapsedMs / charMs(chars)) + 1);

/** A tip's characters as the reader sees them (a letter and its accent are one): the copy's and the word's, not its reading. */
export const tipChars = (text: readonly CoachPart[]) =>
  text.reduce(
    (sum, p) => sum + graphemes(typeof p === "string" ? p : p.text).length,
    0,
  );

/**
 * Whether a tip keeps its button beside it in a phone's strip
 * (`COACH.besideChars`). Only the copy counts, not the pack word, so the
 * choice is the same before and after the pack's words load.
 */
export const fitsBeside = (text: readonly CoachPart[]) =>
  text.reduce((n, p) => n + (typeof p === "string" ? p.length : 0), 0) <=
  COACH.besideChars;

/** Each piece of a tip split where `typed` characters in have shown: the part typed, and the rest. */
export function typedSplit(
  text: readonly CoachPart[],
  typed: number,
): [seen: string, unseen: string][] {
  const pieces = text.map((p) => graphemes(typeof p === "string" ? p : p.text));
  // How many characters the pieces before each one hold.
  const before = pieces.map((_, i) =>
    pieces.slice(0, i).reduce((sum, g) => sum + g.length, 0),
  );

  return pieces.map((g, i) => {
    const n = Math.max(0, Math.min(g.length, typed - before[i]));

    return [g.slice(0, n).join(""), g.slice(n).join("")];
  });
}
