"use client";

import { ROAD_SIGNS_ID } from "@fluency-arcade/core/config/game";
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
import { SignChips } from "../arcade/GameChips";
import { duelCoachGame } from "../duel/duelCoachGame";
import { DuelModeBar } from "../duel/DuelModeBar";
import { Hud } from "../duel/Hud";
import { ReadyLayer, StartHeld } from "../duel/ReadyStart";
import { useGameBack } from "../duel/useGameBack";
import { useSoloDuelSounds } from "../sound/useSoloDuelSounds";
import { RoadGameOver } from "./RoadGameOver";
import { RoadScene, RoadStrip } from "./RoadScene";
import { SignAnswers } from "./SignAnswers";
import { useRoadSigns } from "./useRoadSigns";

import styles from "../duel/game.module.css";
import r from "./roadSigns.module.css";

/**
 * `/arcade/road-signs` (#1318): a Road signs run in the chosen pack, at its
 * own difficulty, from the arcade's word mix (#1247). Guests play all of
 * it; only an account keeps its best and word history. It suspends until
 * the pack's words arrive, inside the page's Suspense, whose fallback is
 * the arcade game skeleton.
 */
export function RoadSignsScreen() {
  return (
    <MenuScreenProvider>
      <RoadSignsView />
    </MenuScreenProvider>
  );
}

function RoadSignsView() {
  const router = useRouter();
  const { pack: shell, openSignIn } = useMenuScreen();
  const pack = use(loadPack(shell.meta.id));
  const difficulty = useGameDifficulty(ROAD_SIGNS_ID).value;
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
        <RoadSignsRun
          pack={pack}
          difficulty={difficulty}
          arcade={book.arcade}
          // An account with no run yet has a best of 0, as in a duel.
          best={bests && (bests[ROAD_SIGNS_ID] ?? 0)}
          signedIn={user != null}
          onMenu={() => router.push("/arcade")}
          onOpenSignIn={openSignIn}
          settings={<SignChips pack={pack} signedIn={user != null} />}
        />
      </StartHeld>
      <MenuSignIn />
    </PortalRoot>
  );
}

/**
 * A run in the duel frame: BACK and sound in the bar, then the HUD, the
 * seaside road, and the four answers, or game over in their place. BACK steps back to the ready screen, and leaves for ARCADE from
 * there (#1175).
 */
function RoadSignsRun({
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
  /** The ready screen's difficulty: the scene's chip and HARD's tag follow it. */
  difficulty: Difficulty;
  arcade: ArcadeBook;
  /** The account's best in this pack; null for a guest. */
  best: number | null;
  signedIn: boolean;
  onMenu: () => void;
  onOpenSignIn: () => void;
  /** Its row under START on the ready screen (`SignChips`). */
  settings: ReactNode;
}) {
  const { state, showing, fuseLit, start, retrySave, toReady, pick } =
    useRoadSigns(pack, difficulty, arcade, best);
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
    <main className={`${styles.screen} ${styles.arcadeScreen} ${r.screen}`}>
      {hurtKey > 0 && (
        <div key={hurtKey} className={styles.hurtFlash} aria-hidden="true" />
      )}
      <DuelModeBar backAria={nav.backAria} onMenu={nav.back} />
      <div className={styles.board}>
        <Hud state={state} arcade combo />
        {phase === "gameOver" ? (
          <>
            <RoadStrip />
            <RoadGameOver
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
            <RoadScene state={state} showing={showing} pack={pack} />
            <SignAnswers state={state} fuseLit={fuseLit} onPick={pick} />
          </>
        )}
        {phase === "idle" && <ReadyLayer onStart={start} settings={settings} />}
      </div>
    </main>
  );
}
