/**
 * Playing one set of daily training (#1436): its words dealt once each in
 * their practice drill, and how far it has got.
 */
import { MATCH } from "../../config/game.ts";
import type { DuelState } from "../../game/duel.ts";
import type { ProgressSquare } from "../../game/progressSquares.ts";
import type {
  MinigameOptions,
  PlayedRound,
  RoundDraw,
  RoundRules,
} from "../../game/types.ts";
import type { LanguagePack } from "../../packs/types.ts";
import { firstOutcomes, type TrainingRound } from "./training.ts";

/** Played rounds as a set's result reads them. */
export const trainingRounds = (
  rounds: readonly PlayedRound[],
): TrainingRound[] =>
  rounds.map((r) => ({ itemId: r.round.itemId, outcome: r.reason }));

/**
 * Deals Matching pairs boards of the words still unpaired, spread evenly
 * over as many boards as they need. A round is dealt only once its board is
 * over, so each one brings a new board; a pair left on one that ran out of
 * time comes back, but for the word it ran out on.
 */
function boardsDraw(
  practice: (itemIds: readonly string[]) => RoundDraw,
  itemIds: readonly string[],
): RoundDraw {
  let left = [...itemIds];
  let dealt = 0;

  return {
    next: () => {
      const boards = Math.ceil(left.length / MATCH.pairsPerBoard);
      const round = practice(
        left.slice(0, Math.ceil(left.length / boards)),
      ).next();

      dealt += 1;

      return round.board
        ? // The fuse tells boards apart by their id.
          { ...round, board: { ...round.board, id: String(dealt) } }
        : round;
    },
    settle: (round) => {
      const over = new Set([round.itemId, ...(round.board?.locked ?? [])]);

      left = left.filter((id) => !over.has(id));
    },
    workIn: () => {
      // A set asks its own words and no others.
    },
  };
}

/** A set's draw: its practice drill's, over the set's words. */
export function trainingDraw(
  pack: LanguagePack,
  rules: Pick<RoundRules, "id" | "startPracticeDraw">,
  opts: MinigameOptions,
  itemIds: readonly string[],
): RoundDraw {
  const practice = (ids: readonly string[]) => {
    const draw = rules.startPracticeDraw?.(pack, opts, ids);

    if (!draw) {
      throw new Error(`${rules.id} has no practice drill`);
    }

    return draw;
  };

  return rules.id === "matching-pairs"
    ? boardsDraw(practice, itemIds)
    : practice(itemIds);
}

/** A set's progress, a square for each word: right or missed by its first answer, then the one being asked. */
export function trainingSquares(
  state: Pick<DuelState, "training" | "rounds" | "phase">,
): ProgressSquare[] {
  const first = [...firstOutcomes(trainingRounds(state.rounds)).values()];
  const asking = state.phase !== "resolving" && state.phase !== "gameOver";

  return (state.training ?? []).map((_, i) => {
    const outcome = first.at(i);

    if (outcome) {
      return outcome === "correct" ? "right" : "missed";
    }

    return asking && i === first.length ? "now" : "toCome";
  });
}
