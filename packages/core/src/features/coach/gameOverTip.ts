/**
 * Stik the stats coach at game over: which tip the coach gives about the
 * game just played. Pure, so the tests share it.
 */
import {
  keepsHistory,
  type MinigameId,
} from "../../game/minigames/shared/ids.ts";

/** The game just played, as the game over coach reads it. */
export type GameOverGame = {
  /** Which minigame it was: one that keeps no word history never names a word or the Wordbook. */
  minigame: MinigameId;
  /** Each round's item and whether it was answered right, oldest first. */
  rounds: readonly { itemId: string; right: boolean }[];
  newBest: boolean;
  /** A daily challenge that counted today: its size and the streak now. Null otherwise. */
  daily: { total: number; streak: number } | null;
};

/** One game over tip: what Stik says, with the numbers and the item it names. */
export type GameOverTip =
  | { kind: "best"; run: number }
  | { kind: "daily"; right: number; total: number; streak: number }
  | { kind: "missedAgain"; itemId: string }
  | { kind: "missed"; itemId: string }
  | { kind: "general" }
  | { kind: "unkept" }
  | { kind: "guestMissed"; itemId: string }
  | { kind: "guest" };

/** The most right answers in a row this game. */
function longestRun(rounds: GameOverGame["rounds"]): number {
  let run = 0;
  let longest = 0;

  for (const r of rounds) {
    run = r.right ? run + 1 : 0;
    longest = Math.max(longest, run);
  }

  return longest;
}

/**
 * The item missed this game that the account missed most before it, or null
 * if none was missed before. A tie goes to the later miss this game.
 */
function missedAgain(
  rounds: GameOverGame["rounds"],
  missTotals: Partial<Record<string, number>>,
): string | null {
  // Each missed item's earlier misses, in the order of its latest miss this game.
  const before = new Map<string, number>();

  for (const r of rounds) {
    if (!r.right) {
      before.delete(r.itemId);
      before.set(r.itemId, missTotals[r.itemId] ?? 0);
    }
  }

  let found: { itemId: string; count: number } | null = null;

  for (const [itemId, count] of before) {
    if (count > 0 && count >= (found?.count ?? 0)) {
      found = { itemId, count };
    }
  }

  return found?.itemId ?? null;
}

/**
 * The one tip after a game: a new best, then a daily challenge that counted,
 * then a word missed again, then the word missed last, then a general tip.
 * A game that keeps no word history (Ticket office) has no word to name and
 * no practice list: an account gets a new best or a plain tip, a guest the
 * sign-in tip.
 * Null `missTotals` is a guest, whose tip comes from this game's rounds only
 * (ADR 0008); otherwise it is the account's misses per item before this
 * game, read before the game is saved (an item not in it counts as never
 * missed).
 */
export function gameOverTip(
  game: GameOverGame,
  missTotals: Partial<Record<string, number>> | null,
): GameOverTip {
  const kept = keepsHistory(game.minigame);
  const last = kept ? game.rounds.findLast((r) => !r.right) : undefined;

  if (!missTotals) {
    return last
      ? { kind: "guestMissed", itemId: last.itemId }
      : { kind: "guest" };
  }

  if (game.newBest) {
    return { kind: "best", run: longestRun(game.rounds) };
  }

  if (game.daily) {
    return {
      kind: "daily",
      right: game.rounds.filter((r) => r.right).length,
      ...game.daily,
    };
  }

  if (!kept) {
    return { kind: "unkept" };
  }

  const again = missedAgain(game.rounds, missTotals);

  if (again) {
    return { kind: "missedAgain", itemId: again };
  }

  return last ? { kind: "missed", itemId: last.itemId } : { kind: "general" };
}

/** Whether the tip's button is OPEN WORDBOOK: one about a miss, or the general one, for an account that keeps word history. */
export const opensWordbook = ({ kind }: GameOverTip): boolean =>
  kind === "missedAgain" || kind === "missed" || kind === "general";

/** The items missed in a game, in order: what game over's read asks about. */
export const missedIds = (rounds: GameOverGame["rounds"]) =>
  rounds.filter((r) => !r.right).map((r) => r.itemId);
