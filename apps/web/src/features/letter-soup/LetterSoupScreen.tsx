"use client";

import { soupBest } from "@fluency-arcade/core/features/letter-soup/soupRun";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { useRouter } from "next/navigation";
import { use } from "react";

import { useArcadeBook } from "@/features/arcade/arcadeBook";
import { useGameDifficulty } from "@/features/arcade/soloSettings";
import { useViewportHeight, viewportVars } from "@/lib/useViewportHeight";

import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";
import { PortalRoot } from "@fluency-arcade/web-ui/components/ui/PortalRoot.tsx";

import { useScreenAccount } from "../../components/ScreenAccount";
import { SoupChips } from "../arcade/GameChips";
import { StartHeld } from "../duel/ReadyStart";
import { useChosenPack } from "../language/ChosenPack";
import { LetterSoup } from "./LetterSoup";

import styles from "../duel/game.module.css";

/**
 * `/arcade/letter-soup`: a Letter soup run in the chosen pack, at its own
 * difficulty, from the arcade's words (#1247). It suspends until the pack's
 * words arrive, inside the page's Suspense, whose fallback is the run's
 * skeleton.
 */
export function LetterSoupScreen() {
  const router = useRouter();
  const shell = useChosenPack();
  const pack = use(loadPack(shell.meta.id));
  const difficulty = useGameDifficulty("letter-soup").value;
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
        <LetterSoup
          pack={pack}
          difficulty={difficulty}
          arcade={book.arcade}
          // An account with no run yet has a best of 0, as in a duel.
          best={bests && soupBest(bests)}
          onMenu={() => router.push("/arcade")}
          settings={<SoupChips pack={pack} signedIn={user != null} />}
        />
      </StartHeld>
    </PortalRoot>
  );
}
