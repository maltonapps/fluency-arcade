"use client";

import { RED_PEN_ID } from "@fluency-arcade/core/config/game";
import { missedIds } from "@fluency-arcade/core/features/coach/gameOverTip";
import type { ArcadeBook, Difficulty } from "@fluency-arcade/core/game/types";
import { loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useRouter } from "next/navigation";
import { type ReactNode, use } from "react";

import { useArcadeBook } from "@/features/arcade/arcadeBook";
import { useGameDifficulty } from "@/features/arcade/soloSettings";
import { usePrefetchGameOverReads } from "@/features/coach/usePrefetchGameOverReads";
import { useViewportHeight, viewportVars } from "@/lib/useViewportHeight";

import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";
import { PortalRoot } from "@fluency-arcade/web-ui/components/ui/PortalRoot.tsx";

import {
  MenuScreenProvider,
  MenuSignIn,
  useMenuScreen,
} from "../../components/MenuScreen";
import { useScreenAccount } from "../../components/ScreenAccount";
import { PenChips } from "../arcade/GameChips";
import { duelCoachGame } from "../duel/duelCoachGame";
import { DuelModeBar } from "../duel/DuelModeBar";
import { Hud } from "../duel/Hud";
import { ReadyLayer, StartHeld } from "../duel/ReadyStart";
import { useGameBack } from "../duel/useGameBack";
import { useSoloDuelSounds } from "../sound/useSoloDuelSounds";
import { RedPenAnswer } from "./RedPenAnswer";
import { RedPenBoard } from "./RedPenBoard";
import { RedPenGameOver } from "./RedPenGameOver";
import { RedPenScene, RedPenStrip } from "./RedPenScene";
import { useRedPen } from "./useRedPen";

import pen from "@fluency-arcade/web-ui/features/red-pen/penPicture.module.css";

import styles from "../duel/game.module.css";
import p from "./redPen.module.css";

/**
 * `/arcade/red-pen` (#1308): a Red pen run in the chosen pack, at its own
 * difficulty, from the arcade's word mix (#1247). Guests play all of it;
 * only an account keeps its best and word history. It suspends until the
 * pack's sentences arrive, inside the page's Suspense, whose fallback is
 * the arcade game skeleton.
 */
export function RedPenScreen() {
  return (
    <MenuScreenProvider>
      <RedPenView />
    </MenuScreenProvider>
  );
}

function RedPenView() {
  const router = useRouter();
  const { pack: shell, openSignIn } = useMenuScreen();
  const pack = use(loadPack(shell.meta.id));
  const difficulty = useGameDifficulty(RED_PEN_ID).value;
  const visible = useViewportHeight();
  const { user, stats } = useScreenAccount();
  const bests = use(stats)?.bests ?? null;
  const book = useArcadeBook(shell.meta.id, user != null);

  return (
    <PortalRoot
      className={styles.page}
      style={{ ...packVars(shell), ...viewportVars(visible) }}
    >
      <StartHeld value={book.waiting}>
        <RedPenRun
          pack={pack}
          difficulty={difficulty}
          arcade={book.arcade}
          // An account with no run yet has a best of 0, as in a duel.
          best={bests && (bests[RED_PEN_ID] ?? 0)}
          signedIn={user != null}
          onMenu={() => router.push("/arcade")}
          onOpenSignIn={openSignIn}
          settings={<PenChips pack={pack} signedIn={user != null} />}
        />
      </StartHeld>
      <MenuSignIn />
    </PortalRoot>
  );
}

/**
 * A run in the duel frame: BACK and sound in the bar, then the HUD, the
 * classroom with its board, and the answer row, or game over in their
 * place. BACK steps back to the ready screen, and leaves for ARCADE from
 * there (#1175).
 */
function RedPenRun({
  pack,
  difficulty,
  arcade,
  best,
  signedIn,
  onMenu,
  onOpenSignIn,
  settings,
}: {
  pack: LanguagePack;
  /** The ready screen's difficulty: the greyed answer row follows it. */
  difficulty: Difficulty;
  arcade: ArcadeBook;
  /** The account's best in this pack; null for a guest. */
  best: number | null;
  signedIn: boolean;
  onMenu: () => void;
  onOpenSignIn: () => void;
  /** Its row under START on the ready screen (`PenChips`). */
  settings: ReactNode;
}) {
  const { state, fuseLit, start, retrySave, toReady, tap, allGood, fix } =
    useRedPen(pack, difficulty, arcade, best);
  const { phase, hurtKey, outcome } = state;
  const nav = useGameBack(phase, { settings, onMenu, toReady });
  // Game over's tip is read while the last answer's band plays.
  const lastBand = phase === "resolving" && outcome?.gameOver;

  useSoloDuelSounds(state, fuseLit);
  usePrefetchGameOverReads(
    pack.meta.id,
    lastBand ? missedIds(duelCoachGame(state).rounds) : null,
    state.startedAt,
  );

  return (
    <main
      className={`${styles.screen} ${styles.arcadeScreen} ${styles.edgeScreen} ${p.screen} ${pen.boardColours}`}
    >
      {hurtKey > 0 && (
        <div key={hurtKey} className={styles.hurtFlash} aria-hidden="true" />
      )}
      <DuelModeBar backAria={nav.backAria} onMenu={nav.back} />
      {/* A miss shakes the chalkboard itself (`RedPenBoard`), not the whole frame. */}
      <div className={styles.board}>
        <Hud state={state} arcade combo />
        {phase === "gameOver" ? (
          <>
            <RedPenStrip />
            <RedPenGameOver
              state={state}
              pack={pack}
              signedIn={signedIn}
              onStart={start}
              onRetrySave={retrySave}
              onOpenSignIn={onOpenSignIn}
            />
          </>
        ) : (
          <>
            <RedPenScene state={state}>
              <RedPenBoard state={state} fuseLit={fuseLit} onTap={tap} />
            </RedPenScene>
            <RedPenAnswer
              state={state}
              pack={pack}
              onAllGood={allGood}
              onFix={fix}
            />
          </>
        )}
        {phase === "idle" && <ReadyLayer onStart={start} settings={settings} />}
      </div>
    </main>
  );
}
