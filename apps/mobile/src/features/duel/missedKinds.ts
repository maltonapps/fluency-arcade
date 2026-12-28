import { DIRECTIONS } from "@fluency-arcade/core/config/game";
import { promptKindsOf } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { AnswerBy, PromptKind } from "@fluency-arcade/core/game/types";

import { MINIGAME_IDS } from "../../game/minigames/mobileMinigames.ts";

const ANSWERED_BY = ["pick", "build"] as const satisfies readonly AnswerBy[];

/**
 * The prompt kinds the app's games ask their missed items by, each
 * combination once: every one is a read of its own (`missedQuery`), so
 * OFFLINE PLAY saves these. Wordbies asks as Word Strike does.
 */
export function missedKindsAsked(): (readonly PromptKind[])[] {
  const asked = MINIGAME_IDS.flatMap((id) =>
    DIRECTIONS.flatMap((direction) =>
      ANSWERED_BY.map((by) => promptKindsOf(id, direction, by)),
    ),
  ).filter((kinds) => kinds.length > 0);

  return [...new Map(asked.map((kinds) => [kinds.join(), kinds])).values()];
}
