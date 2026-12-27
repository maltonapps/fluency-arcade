"use client";

import { missedIds } from "@fluency-arcade/core/features/coach/gameOverTip";
import { type DuelState, missesOf } from "@fluency-arcade/core/game/duel";
import { danceAnswerBy } from "@fluency-arcade/core/game/minigames/listening/danceOffRounds";
import { modeName } from "@fluency-arcade/core/game/modeName";
import type {
  ArcadeBook,
  Difficulty,
  Direction,
  MinigameOptions,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { Account } from "@/features/account/useAccount";
import { usePrefetchGameOverReads } from "@/features/coach/usePrefetchGameOverReads";
import { DailyQuizBar } from "@/features/daily/DailyQuizBar";
import { useDailyStatus } from "@/features/daily/useDailyStatus";
import type { Minigame } from "@/game/types";
import { type DailyRun, useDuel } from "@/game/useDuel";

import { useSoloDuelSounds } from "../sound/useSoloDuelSounds";
import { duelCoachGame } from "./duelCoachGame";
import { DuelModeBar } from "./DuelModeBar";
import { DuelPlay } from "./DuelPlay";
import { edgeToEdge } from "./edgeToEdge";
import { Hud } from "./Hud";
import { KeyboardTip } from "./KeyboardTip.tsx";
import { NamePlate } from "./NamePlate";
import { useGameBack } from "./useGameBack";
import { useKeyboardTip } from "./useKeyboardTip";

import styles from "./game.module.css";

interface DuelProps {
  pack: LanguagePack;
  minigame: Minigame;
  direction: Direction;
  difficulty: Difficulty;
  /** The account's best in this pack and minigame; null for a guest, a practice duel and the daily challenge. */
  best: number | null;
  /** What an arcade run deals from (#1247), in place of the difficulty's tiers; absent for every other game and a drill. */
  book?: ArcadeBook;
  /** A practice duel's missed items, the only ones it draws; null for any other duel. */
  practice: readonly string[] | null;
  /** Set for the daily challenge: the day whose set is asked. Keep it stable between renders. */
  daily?: DailyRun | null;
  onMenu: () => void;
  account: Account;
  /** Opens the sign-in dialog for a guest's coach tip; absent where guests never play (the daily challenge). */
  onOpenSignIn?: () => void;
  /** An arcade game's settings under START (`ReadyChips`); none in a practice duel or the daily challenge. */
  settings?: ReactNode;
}

/** A duel's options: Dance-off's also say how its difficulty has it answered, kept with its saved game (#1210, #1250). */
function duelOptions(
  minigame: Minigame,
  pack: LanguagePack,
  dealt: MinigameOptions,
): MinigameOptions {
  return minigame.id === "listening"
    ? { ...dealt, answerBy: danceAnswerBy(pack, dealt) }
    : dealt;
}

/** Reads game over's tip while the last answer's band plays. */
function usePrefetchTip(packId: string, state: DuelState) {
  const lastBand = state.phase === "resolving" && state.outcome?.gameOver;

  usePrefetchGameOverReads(
    packId,
    lastBand ? missedIds(duelCoachGame(state).rounds) : null,
    state.startedAt,
  );
}

/**
 * One duel: the ready screen, the rounds and game over; Escape is BACK
 * outside a live round. A daily challenge is the day's fixed set, under the
 * quiz's own bar and with no name plate: its name is the bar's DAILY strip
 * (board Dl60A*).
 */
export function Duel({
  pack,
  minigame,
  direction,
  difficulty,
  best,
  book,
  practice,
  daily = null,
  onMenu,
  account,
  onOpenSignIn,
  settings,
}: DuelProps) {
  const t = useTranslations();

  const dealt = { direction, difficulty, arcade: book };
  const opts = duelOptions(minigame, pack, dealt);
  const { state, fuseLit, settled, start, retrySave, toReady, submit, spoken } =
    useDuel(pack, minigame, opts, best, practice, daily);

  const tip = useKeyboardTip(minigame, state.round.answerLang, start);

  useSoloDuelSounds(state, fuseLit, minigame.arcade?.sounds);
  usePrefetchTip(pack.meta.id, state);
  const nav = useGameBack(state.phase, { settings, onMenu, toReady });
  const lost = state.hurtKey > 0;
  const { arcade } = minigame;
  const dailyLoad = useDailyStatus(pack.meta.id, daily != null && settled);

  return (
    <main
      className={`${styles.screen} ${arcade ? styles.arcadeScreen : ""} ${edgeToEdge(minigame.id) ? styles.edgeScreen : ""}`}
    >
      {lost && (
        <div
          key={state.hurtKey}
          className={styles.hurtFlash}
          aria-hidden="true"
        />
      )}
      {daily ? (
        <DailyQuizBar state={state} onMenu={onMenu} />
      ) : (
        <DuelModeBar backAria={nav.backAria} onMenu={nav.back} />
      )}
      {/* The two jolts are alike; taking turns on each miss replays it back to back, in every mode (a daily challenge breaks no heart of yours). */}
      <div
        className={`${styles.board} ${lost ? (missesOf(state.rounds).length % 2 ? styles.boardJolt : styles.boardJoltAgain) : ""}`}
      >
        {/* An arcade game has no name plate (#821). */}
        {!daily && !arcade && (
          <NamePlate name={modeName(t, minigame.id).toUpperCase()} />
        )}
        <Hud state={state} arcade={arcade != null} combo={arcade?.hudCombo} />
        <DuelPlay
          state={state}
          pack={pack}
          minigame={minigame}
          fuseLit={fuseLit}
          signedIn={account.user != null}
          daily={daily != null}
          dailyLoad={dailyLoad}
          onStart={tip.onStart}
          onRetrySave={retrySave}
          onSubmit={submit}
          onSpoken={spoken}
          settings={settings}
          onMenu={onMenu}
          onOpenSignIn={onOpenSignIn}
        />
      </div>
      <KeyboardTip language={tip.language} onDone={tip.close} />
    </main>
  );
}
