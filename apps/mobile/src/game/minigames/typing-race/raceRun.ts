/**
 * An Avalanche run's draw in the app, as a plain function over core's. No
 * React; loadable by `node --test`.
 */
import {
  type RaceDraw,
  racePool,
  startRaceDraw,
} from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import type { MinigameOptions } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

/**
 * A run's draw at GO: the difficulty's pieces from the arcade's book
 * (#1247), or a PLAY link's `grammar` point's own, with the account's missed Typing race items worked in early (ADR
 * 0010), as on the web. None (offline, or not read yet) deals a plain shuffle.
 */
export function raceDraw(
  pack: LanguagePack,
  opts: Pick<MinigameOptions, "difficulty" | "grammar" | "arcade">,
  missed: readonly string[] | undefined,
): RaceDraw {
  const draw = startRaceDraw(racePool(pack, opts));

  if (missed?.length) {
    draw.workIn(missed);
  }

  return draw;
}
