import {
  DANCE_OFF_DUEL_SOUNDS,
  danceOffSounds,
} from "@fluency-arcade/core/features/sound/arcadeDuelSounds";
import { danceAnswerBy } from "@fluency-arcade/core/game/minigames/listening/danceOffRounds";
import { promptKindsOf } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { MinigameOptions } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";

import {
  MINIGAME_RULES,
  type MobileRoundMinigameId,
} from "@/game/minigames/mobileMinigames";
import { useSoloDuel } from "@/game/useSoloDuel";

import { bestQuery } from "./accountSaves";
import { dueQuery, missedQuery } from "./duelReads";

const DANCE_OFF = { pick: danceOffSounds, names: DANCE_OFF_DUEL_SOUNDS };

/** A duel with what the account has for it, and how its difficulty has it answered. */
export function useAccountDuel(
  pack: LanguagePack,
  minigameId: MobileRoundMinigameId,
  opts: MinigameOptions,
  practice: readonly string[] | null,
) {
  const dance = minigameId === "listening";
  // How Dance-off's difficulty has it answered, kept with its saved game (#1210).
  const answerBy = dance ? danceAnswerBy(pack, opts) : undefined;
  const kinds = promptKindsOf(minigameId, opts.direction, answerBy);
  // A practice duel has no best, and deals only its items: no due ones.
  const { best, ...account } = useReads(
    pack.meta.id,
    minigameId,
    kinds,
    !practice,
  );
  const duel = useSoloDuel(pack, MINIGAME_RULES[minigameId], opts, best, {
    practice,
    account,
    sounds: dance ? DANCE_OFF : undefined,
  });

  return { ...duel, answerBy };
}

/** What the account has for a duel: the last missed items of the prompt `kinds` it asks and, for a duel of the whole `pool`, its best score and due items. */
function useReads(
  packId: string,
  minigameId: MobileRoundMinigameId,
  kinds: ReturnType<typeof promptKindsOf>,
  pool: boolean,
) {
  const { data: best = null } = useQuery({
    ...bestQuery(packId, minigameId),
    enabled: pool,
  });
  const { data: due } = useQuery({ ...dueQuery(packId, kinds), enabled: pool });
  const { data: missed } = useQuery(missedQuery(packId, kinds));

  return { best, due, missed };
}
