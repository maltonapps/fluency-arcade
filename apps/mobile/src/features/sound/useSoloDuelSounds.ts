import {
  type ArcadeSoundView,
  arcadeSoundView,
} from "@fluency-arcade/core/features/sound/arcadeDuelSounds";
import { duelSounds } from "@fluency-arcade/core/features/sound/duelSounds";
import { DUEL_SOUND_NAMES } from "@fluency-arcade/core/features/sound/soundBank";
import type { DuelState } from "@fluency-arcade/core/game/duel";

import { type GameSounds, useDuelSounds } from "./useDuelSounds";

/** What a solo duel plays: a duel's sounds, or an arcade game's own. */
export type SoloDuelSounds = GameSounds<ArcadeSoundView>;

const DUEL: SoloDuelSounds = { pick: duelSounds, names: DUEL_SOUND_NAMES };

/**
 * A solo duel's sounds, the daily challenge's included (ADR 0016): what the
 * duel shows, played by `sounds` (a duel's, or an arcade game's own, as
 * Ticket office's).
 */
export function useSoloDuelSounds(
  state: DuelState,
  fuseLit: number,
  sounds: SoloDuelSounds = DUEL,
) {
  useDuelSounds(arcadeSoundView(state, fuseLit), sounds);
}
