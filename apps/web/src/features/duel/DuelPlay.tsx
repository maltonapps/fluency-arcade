import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import type { ReactNode } from "react";

import type { DailyLoad } from "@/features/daily/useDailyStatus";
import type { Minigame } from "@/game/types";

import { DuelBoard } from "./DuelBoard";
import { DuelGameOver } from "./DuelGameOver";
import { ReadyLayer } from "./ReadyStart";

/**
 * A solo duel under its HUD: the board from the ready screen to the last
 * round (an arcade game's START in the ready layer over it), then game over. An arcade game's scene stays over game over's
 * panel as its picture, and its own result takes the score's place.
 */
export function DuelPlay({
  state,
  pack,
  minigame,
  fuseLit,
  signedIn,
  daily,
  dailyLoad,
  onStart,
  onRetrySave,
  onSubmit,
  onSpoken,
  settings,
  onMenu,
  onOpenSignIn,
}: {
  state: DuelState;
  pack: LanguagePack;
  minigame: Minigame;
  fuseLit: number;
  signedIn: boolean;
  /** Whether this duel is the daily challenge. */
  daily: boolean;
  dailyLoad: DailyLoad | undefined;
  onStart: () => void;
  /** Game over's TRY AGAIN, when the duel wasn't saved. */
  onRetrySave: () => void;
  onSubmit: (answer: string, itemId?: string) => void;
  onSpoken: () => void;
  /** An arcade game's row under START (`ReadyChips`); none in a practice duel or the daily challenge. */
  settings: ReactNode;
  onMenu: () => void;
  onOpenSignIn?: () => void;
}) {
  const { arcade } = minigame;
  const board = (
    <DuelBoard
      state={state}
      pack={pack}
      minigame={minigame}
      fuseLit={fuseLit}
      onStart={onStart}
      onSubmit={onSubmit}
      onSpoken={onSpoken}
    />
  );

  if (state.phase !== "gameOver") {
    return (
      <>
        {board}
        {arcade && state.phase === "idle" && (
          <ReadyLayer onStart={onStart} settings={settings} />
        )}
      </>
    );
  }

  return (
    <>
      {arcade && board}
      <DuelGameOver
        state={state}
        pack={pack}
        signedIn={signedIn}
        daily={daily}
        dailyLoad={dailyLoad}
        onStart={onStart}
        onRetrySave={onRetrySave}
        onMenu={onMenu}
        onOpenSignIn={onOpenSignIn}
        result={arcade && <arcade.Result state={state} />}
        review={arcade?.review?.(state)}
      />
    </>
  );
}
