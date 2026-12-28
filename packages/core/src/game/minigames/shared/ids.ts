import { DIRECTIONS } from "../../../config/game.ts";
import type { AnswerBy, Direction, PromptKind } from "../../types.ts";

/** Every prompt kind, in the order the Wordbook shows them. */
export const PROMPT_KINDS = [
  ...DIRECTIONS,
  "gap",
  "matchToTarget",
  "matchToBase",
  "typing",
] as const satisfies readonly PromptKind[];

/**
 * Every minigame's id and the prompt kinds it may ask. Plain data, so the
 * server can check a duel without loading the minigames' components.
 */
export const MINIGAME_PROMPT_KINDS = {
  "word-strike": ["toTarget", "toBase"],
  "gap-guard": ["gap"],
  "multiple-choice": ["toTarget", "toBase"],
  "matching-pairs": ["matchToTarget", "matchToBase"],
  // Rounds count under the gap sentence they build, so Gap Guard and Sentence building share missed items.
  "sentence-building": ["gap"],
  // A shown word or sentence typed out: its own kind, so copying text never counts as a recall miss elsewhere.
  "typing-race": ["typing"],
  // Dance-off's words count base → target however they are answered (typed back until #1251), so word
  // history keeps one record; its sentences under the gap sentence heard, as Sentence building's do. Target → base
  // stays for a phone app from before #1107, which kept picked meanings under it.
  listening: ["toTarget", "toBase", "gap"],
  // Number prompts are generated, not pack items: none is kept in word history.
  numbers: [],
} as const satisfies Record<string, readonly PromptKind[]>;

export type MinigameId = keyof typeof MINIGAME_PROMPT_KINDS;

/**
 * Whether a duel of this minigame goes into word history (the round log, the
 * Wordbook and stats): every one with prompt kinds. Numbers has none, as its
 * number prompts are generated rather than pack items.
 */
export const keepsHistory = (minigame: MinigameId): boolean =>
  MINIGAME_PROMPT_KINDS[minigame].length > 0;

/** Whether a value read from the server is a prompt kind: one some minigame asks. */
export const isPromptKind = (v: unknown): v is PromptKind =>
  Object.values(MINIGAME_PROMPT_KINDS).some((kinds) =>
    kinds.some((kind) => kind === v),
  );

/** The minigames dealt in rounds under a fuse: every one but Typing race, which runs one clock for the whole run. */
export type RoundMinigameId = Exclude<MinigameId, "typing-race">;

/**
 * The minigames whose duel asks every round the duel's one direction. Multiple
 * choice picks a direction per round instead, so its duel has none, and
 * Matching pairs shows both languages either way. Keep in step with
 * `usesDirection` on each minigame module (components stay out of this file
 * so the server can load it).
 */
const FIXED_DIRECTION_MINIGAMES: readonly MinigameId[] = ["word-strike"];

/**
 * The prompt kind a duel of this minigame asks: its direction, or gaps. Multiple
 * choice asks either direction per round, so it takes the direction given.
 */
export function promptKindFor(
  minigame: MinigameId,
  direction: Direction,
): PromptKind {
  switch (minigame) {
    case "word-strike":
    case "multiple-choice":
      return direction;
    case "listening":
      return "toTarget";
    case "gap-guard":
    case "sentence-building":
      return "gap";
    case "typing-race":
      return "typing";
    // One way only; older duels also have matchToBase rounds.
    case "matching-pairs":
      return "matchToTarget";
    case "numbers":
      throw new Error("Numbers asks number prompts, which have no prompt kind");

    default: {
      const unhandled: never = minigame;

      throw new Error(`Unknown minigame ${String(unhandled)}`);
    }
  }
}

/**
 * Whether a duel's prompt kind is one this minigame asks with this duel
 * direction. A minigame with a fixed direction asks that one way; one without
 * (Gap Guard, Multiple choice, Matching pairs, Sentence building, Listening) has no direction and may ask any of its kinds.
 */
export function isKindOf(
  minigame: MinigameId,
  direction: Direction | null,
  kind: PromptKind,
): boolean {
  const fixed = FIXED_DIRECTION_MINIGAMES.includes(minigame);

  if (fixed !== (direction !== null)) {
    return false;
  }

  if (direction !== null) {
    return kind === promptKindFor(minigame, direction);
  }

  return (MINIGAME_PROMPT_KINDS[minigame] as readonly PromptKind[]).includes(
    kind,
  );
}

/** The direction a duel of this minigame keeps, as solo sends it: the minigame's fixed one, or none. */
export const duelDirection = (
  minigame: MinigameId,
  direction: Direction,
): Direction | null =>
  FIXED_DIRECTION_MINIGAMES.includes(minigame) ? direction : null;

/**
 * The prompt kinds a duel of this minigame asks, so the missed and due items
 * it works in come from them: its one direction's kind, Dance-off's by how
 * its difficulty is answered (words picked, sentences built, #1250), or
 * every kind it may ask.
 */
export function promptKindsOf(
  minigame: MinigameId,
  direction: Direction,
  answerBy?: AnswerBy,
): readonly PromptKind[] {
  if (minigame === "listening") {
    return answerBy === "build" ? ["gap"] : ["toTarget"];
  }

  return FIXED_DIRECTION_MINIGAMES.includes(minigame)
    ? [promptKindFor(minigame, direction)]
    : MINIGAME_PROMPT_KINDS[minigame];
}

/**
 * A duel's direction as the server keeps it. Matching pairs had a direction
 * until #323, and a tab still on an older bundle sends one: its rounds are
 * either match kind, so the duel is kept with no direction, like a new one.
 */
export function recordedDirection(
  minigame: MinigameId,
  direction: Direction | null,
): Direction | null {
  return minigame === "matching-pairs" ? null : direction;
}

/** The minigame and direction a prompt kind belongs to; the way back from `promptKindFor` (Multiple choice's rounds count under Word Strike's kinds). */
export function wayOf(kind: PromptKind): {
  minigame: MinigameId;
  direction: Direction | null;
} {
  switch (kind) {
    case "toTarget":
    case "toBase":
      return { minigame: "word-strike", direction: kind };
    case "gap":
      return { minigame: "gap-guard", direction: null };
    case "matchToTarget":
    case "matchToBase":
      return { minigame: "matching-pairs", direction: null };
    case "typing":
      return { minigame: "typing-race", direction: null };

    default: {
      const unhandled: never = kind;

      throw new Error(`Unknown prompt kind ${String(unhandled)}`);
    }
  }
}

/** The minigame and direction a practice way means: a prompt kind, or a minigame's id when it has no direction of its own. */
export function practiceWayOf(way: PromptKind | MinigameId): {
  minigame: MinigameId;
  direction: Direction | null;
} {
  return way in MINIGAME_PROMPT_KINDS
    ? { minigame: way as MinigameId, direction: null }
    : wayOf(way as PromptKind);
}
