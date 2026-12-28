import { WORDBIES_ID } from "@fluency-arcade/core/config/game";
import type { WeakWayKind } from "@fluency-arcade/core/features/wordbook/weakWay";
import { gameHref } from "@fluency-arcade/core/game/gamePaths";

import type { Practice } from "@fluency-arcade/web-ui/features/progress-page/progressSite.ts";

/** Where each weak way's PLAY opens: each saves its param as the player's own setting. */
const WAYS: Record<WeakWayKind, string> = {
  toTarget: `${gameHref(WORDBIES_ID)}?direction=toTarget`,
  toBase: `${gameHref(WORDBIES_ID)}?direction=toBase`,
  gap: "/study/session?type=gap-guard",
  listening: gameHref("listening"),
  typing: `${gameHref(WORDBIES_ID)}?difficulty=normal`,
};

/** Where a finding of the Progress page is practised: study mode, or a game. */
export function practiceHref(practice: Practice): string {
  if ("way" in practice) {
    return WAYS[practice.way];
  }

  return "deck" in practice
    ? `/study/session?deck=${practice.deck}`
    : `/study/session?topic=${practice.topic}`;
}
