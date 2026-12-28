"use client";

import {
  DIFFICULTIES,
  DIRECTIONS,
  WORDBIES_ID,
} from "@fluency-arcade/core/config/game";
import { wordbiesBest } from "@fluency-arcade/core/features/wordbies/wordbiesRecord";
import { gameHref } from "@fluency-arcade/core/game/gamePaths";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { useRouter, useSearchParams } from "next/navigation";
import { use, useEffect } from "react";

import { useArcadeBook } from "@/features/arcade/arcadeBook";
import {
  useGameDifficulty,
  useSoloSettings,
} from "@/features/arcade/soloSettings";
import { useViewportHeight, viewportVars } from "@/lib/useViewportHeight";

import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";
import { PortalRoot } from "@fluency-arcade/web-ui/components/ui/PortalRoot.tsx";

import { useScreenAccount } from "../../components/ScreenAccount";
import { WordbiesChips } from "../arcade/GameChips";
import { StartHeld } from "../duel/ReadyStart";
import { useChosenPack } from "../language/ChosenPack";
import { Wordbies } from "./Wordbies";

import styles from "../duel/game.module.css";

/**
 * `/arcade/wordbies`: a Wordbies run in the chosen pack, at Wordbies' own
 * difficulty and Word Strike's direction, from the arcade's words (#1247).
 * A `?direction=` or `?difficulty=` (TRIPS YOU UP, #592) is saved as its
 * direction or difficulty. It suspends
 * until the pack's words arrive, inside the page's Suspense, whose fallback
 * is the run's skeleton.
 */
export function WordbiesScreen() {
  const router = useRouter();
  const shell = useChosenPack();
  const pack = use(loadPack(shell.meta.id));
  const { value: difficulty, set: setDifficulty } =
    useGameDifficulty("wordbies");
  const { direction, setDirection } = useSoloSettings();
  const visible = useViewportHeight();
  const { user, stats } = useScreenAccount();
  const bests = use(stats)?.bests ?? null;
  const book = useArcadeBook(shell.meta.id, user != null);
  const params = useSearchParams();
  const askedDirection = params.get("direction");
  const askedDifficulty = params.get("difficulty");
  // TRIPS YOU UP's old `?answer=`, from before the difficulty set it (#1252): only dropped.
  const oldAnswer = params.has("answer");

  // The params then leave the address, so a reload or a shared link doesn't
  // undo a setting the player picks later; an unknown value is dropped unsaved.
  useEffect(() => {
    if (askedDirection === null && askedDifficulty === null && !oldAnswer) {
      return;
    }

    const way = DIRECTIONS.find((d) => d === askedDirection);
    const level = DIFFICULTIES.find((d) => d === askedDifficulty);

    if (way) {
      setDirection(way);
    }

    if (level) {
      setDifficulty(level);
    }

    router.replace(gameHref(WORDBIES_ID), { scroll: false });
  }, [
    askedDirection,
    askedDifficulty,
    oldAnswer,
    router,
    setDirection,
    setDifficulty,
  ]);

  return (
    <PortalRoot
      className={styles.page}
      style={{ ...packVars(shell), ...viewportVars(visible) }}
    >
      <StartHeld value={book.waiting}>
        <Wordbies
          pack={pack}
          difficulty={difficulty}
          direction={direction}
          arcade={book.arcade}
          // An account with no run yet has a best of 0, as in a duel.
          best={bests && wordbiesBest(bests)}
          onMenu={() => router.push("/arcade")}
          settings={<WordbiesChips pack={pack} signedIn={user != null} />}
        />
      </StartHeld>
    </PortalRoot>
  );
}
