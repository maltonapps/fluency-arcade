"use client";

import type { ArcadeGame } from "@fluency-arcade/core/features/arcade/arcadeGames";
import type { MissedLists } from "@fluency-arcade/core/features/study/missedLists";
import type { MinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import { loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useRouter } from "next/navigation";
import { type ReactNode, use } from "react";

import {
  useGameDifficulty,
  useSoloSettings,
} from "@/features/arcade/soloSettings";
import { getMinigame } from "@/game/minigames";
import { isRoundMinigame } from "@/game/types";
import { useViewportHeight, viewportVars } from "@/lib/useViewportHeight";

import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";
import { PortalRoot } from "@fluency-arcade/web-ui/components/ui/PortalRoot.tsx";

import {
  MenuScreenProvider,
  MenuSignIn,
  useMenuScreen,
} from "../../components/MenuScreen";
import { useScreenAccount } from "../../components/ScreenAccount";
import { Duel } from "../duel/Duel";
import { StartHeld } from "../duel/ReadyStart";
import { useArcadeBook } from "./arcadeBook";
import { DanceChips, RaceChips, TicketChips } from "./GameChips";
import { useSoloView } from "./useSoloView";

import styles from "../duel/game.module.css";

/**
 * The arcade minigames with a difficulty of their own (#823, Ticket
 * office's #867); null for a practice duel's, which reads the shared one.
 */
const ownDifficultyGame = (id: MinigameId): ArcadeGame | null =>
  id === "typing-race" || id === "listening" || id === "numbers" ? id : null;

/** The arcade minigames that deal the arcade's words (#1247): Avalanche run and Dance-off. */
const dealsArcadeWords = (id: MinigameId) =>
  id === "typing-race" || id === "listening";

/**
 * A game's settings under START (#823): an arcade game's own chips; none
 * for a practice duel, or a practice game opened by a hub tip.
 */
function gameSettings(
  game: MinigameId,
  pack: LanguagePack,
  signedIn: boolean,
): ReactNode {
  switch (game) {
    case "typing-race":
      return <RaceChips pack={pack} signedIn={signedIn} />;
    case "listening":
      return <DanceChips pack={pack} signedIn={signedIn} />;
    case "numbers":
      return <TicketChips pack={pack} signedIn={signedIn} />;
    default:
      return null;
  }
}

/**
 * The game runner at `/arcade/<slug>` (#823, #894): the chosen pack's game, opened
 * at its ready screen from its ARCADE card, or a practice duel from the
 * hub's and study mode's practice links. BACK goes to the ARCADE page, or
 * to study mode for a drill it started.
 * It suspends until the pack's words and the account's bests arrive, inside
 * the page's Suspense.
 */
export function SoloScreen(props: {
  game: MinigameId;
  /** The account's missed items, read with the page so a practice duel has them before START; null for a guest. */
  missed: MissedLists | null;
}) {
  return (
    <MenuScreenProvider>
      <SoloView {...props} />
    </MenuScreenProvider>
  );
}

function SoloView({
  game,
  missed,
}: {
  game: MinigameId;
  missed: MissedLists | null;
}) {
  const router = useRouter();
  const { pack: shell, account, openSignIn } = useMenuScreen();
  const pack = use(loadPack(shell.meta.id));
  const bests = use(useScreenAccount().stats)?.bests ?? null;
  const minigame = getMinigame(game);
  const difficulty = useGameDifficulty(ownDifficultyGame(game)).value;
  const { direction } = useSoloSettings();
  const book = useArcadeBook(shell.meta.id, account.user != null);
  // The duel fits the visible height, so a phone keyboard doesn't push it off screen.
  const visible = useViewportHeight();
  const { run, practice } = useSoloView(pack, direction, missed);
  // A drill keeps no best; an account with no score in the game yet has 0.
  const best = practice == null && bests ? (bests[game] ?? 0) : null;
  // A drill deals its own items, not the arcade's.
  const arcade =
    practice == null && dealsArcadeWords(game) ? book.arcade : undefined;
  const held = arcade !== undefined && book.waiting;
  // A drill started in study mode goes back there (#786).
  const back = () => router.push(practice?.back ?? "/arcade");
  const settings =
    practice == null && gameSettings(game, pack, account.user != null);

  return (
    <PortalRoot
      className={styles.page}
      style={{ ...packVars(shell), ...viewportVars(visible) }}
    >
      <StartHeld value={held}>
        {isRoundMinigame(minigame) ? (
          <Duel
            key={`${game}-${String(run)}`}
            pack={pack}
            minigame={minigame}
            direction={practice?.direction ?? direction}
            difficulty={difficulty}
            best={best}
            book={arcade}
            practice={practice?.itemIds ?? null}
            onMenu={back}
            account={account}
            onOpenSignIn={openSignIn}
            settings={settings}
          />
        ) : (
          <minigame.Screen
            key={`${game}-${String(run)}`}
            pack={pack}
            difficulty={difficulty}
            best={best}
            book={arcade}
            account={account}
            onMenu={back}
            onOpenSignIn={openSignIn}
            settings={settings}
          />
        )}
      </StartHeld>
      <MenuSignIn />
    </PortalRoot>
  );
}
