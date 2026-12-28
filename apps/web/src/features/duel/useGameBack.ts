import { backToReady, leavesOnEscape } from "@fluency-arcade/core/game/back";
import type { Phase } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { useEscape } from "@fluency-arcade/web-ui/lib/useEscape.ts";

/**
 * A game's BACK (#1175), Escape included outside a live round: in a game
 * with `settings`, from a round or game over, back to its ready screen (`toReady`); on the
 * ready screen, `onMenu` leaves. `backAria` names BACK where it goes: the
 * ready screen, or `leaveAria` (undefined: plain "Back").
 */
export function useGameBack(
  phase: Phase,
  {
    settings,
    onMenu,
    toReady,
    leaveAria,
  }: {
    /** The ready screen's settings row (`ReadyChips`); none in a practice duel or the daily challenge. */
    settings: ReactNode;
    onMenu: () => void;
    toReady: () => void;
    leaveAria?: string;
  },
) {
  const t = useTranslations();
  const steps = backToReady(phase, Boolean(settings));
  const back = steps ? toReady : onMenu;

  useEscape(back, { enabled: leavesOnEscape(phase) });

  return {
    back,
    backAria: steps ? t("nav.backToReadyAria") : leaveAria,
  };
}
