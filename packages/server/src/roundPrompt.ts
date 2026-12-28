/**
 * Whether a round sent to word history names a real prompt of the pack:
 * plain functions, so they can be tested with `node --test`.
 */
import { FLASHCARDS_ID } from "@fluency-arcade/core/config/game";
import type { PromptKind } from "@fluency-arcade/core/game/types";

/** Word and phrase ids, and the item each gap prompt tests, retired ones included (ids are never reused). */
export interface PackPrompts {
  words: Set<string>;
  /** Asked only by the daily challenge, to base, and by flashcards either way. */
  phrases: Set<string>;
  gapTests: Map<string, string>;
}

/** A pack's prompts; takes only the ids, so a test can build a pack of them. */
export const packPrompts = (pack: {
  words: readonly { id: string }[];
  phrases: readonly { id: string }[];
  gaps: readonly { id: string; tests: string }[];
}): PackPrompts => ({
  words: new Set(pack.words.map((w) => w.id)),
  phrases: new Set(pack.phrases.map((p) => p.id)),
  gapTests: new Map(pack.gaps.map((g) => [g.id, g.tests])),
});

const isWord = (p: PackPrompts, promptId: string, itemId: string) =>
  promptId === itemId && p.words.has(itemId);

const isGap = (p: PackPrompts, promptId: string, itemId: string) =>
  p.gapTests.get(promptId) === itemId;

/**
 * Which items a prompt kind asks: a gap round asks a gap sentence under the
 * item it tests; Typing race types a word as itself or a gap sentence under
 * its item; the rest ask a word as itself (Matching pairs too).
 */
export function kindAsks(kind: PromptKind): "word" | "gap" | "both" {
  switch (kind) {
    case "gap":
      return "gap";
    case "typing":
      return "both";
    case "toTarget":
    case "toBase":
    case "matchToTarget":
    case "matchToBase":
      return "word";

    default: {
      const unhandled: never = kind;

      throw new Error(`Unknown prompt kind ${String(unhandled)}`);
    }
  }
}

/** Whether the duel asks phrases in the round's prompt kind: a daily run to base, a flashcard session either way. */
const asksPhrase = (
  kind: PromptKind,
  { daily, flashcards }: { daily: boolean; flashcards: boolean },
) =>
  (daily && kind === "toBase") ||
  (flashcards && (kind === "toBase" || kind === "toTarget"));

/** Which phrases a duel may ask, as `namesPrompt` takes them: a daily run's, or a flashcard session's (#1164). */
export const phraseOptions = (d: {
  minigameId: string;
  daily?: unknown;
}): { daily: boolean; flashcards: boolean } => ({
  daily: d.daily != null,
  flashcards: d.minigameId === FLASHCARDS_ID,
});

/**
 * Whether the round asks a real prompt of the pack in a way its prompt kind
 * can. A phrase counts only asked as itself, in a daily run (`daily`) to
 * base or in a flashcard session (`flashcards`, #1164) either way.
 */
export function namesPrompt(
  p: PackPrompts,
  r: { promptKind: PromptKind; promptId: string; itemId: string },
  {
    daily = false,
    flashcards = false,
  }: { daily?: boolean; flashcards?: boolean } = {},
): boolean {
  const asks = kindAsks(r.promptKind);
  const phrase =
    asksPhrase(r.promptKind, { daily, flashcards }) &&
    r.promptId === r.itemId &&
    p.phrases.has(r.itemId);

  return (
    phrase ||
    (asks !== "gap" && isWord(p, r.promptId, r.itemId)) ||
    (asks !== "word" && isGap(p, r.promptId, r.itemId))
  );
}
