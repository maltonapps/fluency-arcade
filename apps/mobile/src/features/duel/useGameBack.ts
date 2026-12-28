import { backToReady, leavesOnEscape } from "@fluency-arcade/core/game/back";
import type { Phase } from "@fluency-arcade/core/game/types";
import { Keyboard } from "react-native";
import { useTranslations } from "use-intl";

import { useDeviceBack } from "@/lib/useDeviceBack";
import { useKey } from "@/lib/useKey";

/**
 * A game's BACK (#1175): in a game with `settings`, from a round or game
 * over, back to its ready screen (`toReady`), and Android's back button does
 * the same; on the ready screen, `onBack` leaves, as the back button does
 * there. The swipe back is off on game screens (`GAME` in the root layout).
 * The keyboard goes down with the round: the ready screen's answer row is
 * disabled. In a browser Escape is BACK too, but never in a round, which it
 * would throw away. `label` names BACK while it goes to the ready screen; undefined
 * while it leaves, for the screen's own name.
 */
export function useGameBack(
  phase: Phase,
  settings: boolean,
  onBack: () => void,
  toReady: () => void,
): { back: () => void; label: string | undefined } {
  const t = useTranslations();
  const steps = backToReady(phase, settings);
  const stepBack = () => {
    Keyboard.dismiss();
    toReady();
  };

  useDeviceBack(steps, stepBack);
  useKey("Escape", steps ? stepBack : onBack, leavesOnEscape(phase));

  return steps
    ? { back: stepBack, label: t("nav.backToReadyAria") }
    : { back: onBack, label: undefined };
}
