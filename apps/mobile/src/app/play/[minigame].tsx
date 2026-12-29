import { DIRECTIONS } from "@fluency-arcade/core/config/game";
import { GRAMMAR_PARAM } from "@fluency-arcade/core/game/gamePaths";
import { playedGrammar } from "@fluency-arcade/core/game/minigames/shared/grammarGaps";
import type { Direction } from "@fluency-arcade/core/game/types";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { Suspense, use } from "react";

import { Screen } from "@/components/Screen";
import { useArcadeBook } from "@/features/arcade/arcadeBook";
import { Duel } from "@/features/duel/Duel";
import { StartHeld } from "@/features/duel/StartButton";
import { useSettings } from "@/features/settings/SettingsProvider";
import {
  useSpeaks,
  VOICES_COME_LATE,
} from "@/game/minigames/listening/useDeviceVoices";
import {
  isMinigameId,
  minigamesFor,
  type MobileMinigameId,
} from "@/game/minigames/mobileMinigames";
import { TicketOfficeScreen } from "@/game/minigames/numbers/TicketOfficeScreen";
import { RaceScreen } from "@/game/minigames/typing-race/RaceScreen";
import { goBack } from "@/lib/goBack";

/**
 * The minigame in the route, in the chosen language and settings: a solo
 * duel, Typing race's run, or Ticket office. With `practice` (item ids, space-separated:
 * ids have no spaces), the Wordbook's practice duel of those items, in
 * `direction` when it names one. With `grammar`, a PLAY link's grammar
 * point for Avalanche run.
 */
export default function Play() {
  const {
    minigame,
    practice,
    direction,
    [GRAMMAR_PARAM]: grammar,
  } = useLocalSearchParams();
  const { packId } = useSettings();

  // No language chosen yet, or a minigame the app doesn't have: back to the first screen.
  if (packId == null || !isMinigameId(minigame)) {
    return <Redirect href="/" />;
  }

  return (
    <Suspense fallback={<Screen>{null}</Screen>}>
      <PlayDuel
        packId={packId}
        minigameId={minigame}
        practice={
          typeof practice === "string"
            ? practice.split(" ").filter(Boolean)
            : null
        }
        grammar={typeof grammar === "string" ? grammar : null}
        way={DIRECTIONS.find((d) => d === direction) ?? null}
      />
    </Suspense>
  );
}

/** The game, once the pack's words and gaps have arrived. */
function PlayDuel({
  packId,
  minigameId,
  practice,
  grammar,
  way,
}: {
  packId: string;
  minigameId: MobileMinigameId;
  /** A practice duel's items; null for a duel of the whole pool. */
  practice: string[] | null;
  /** Avalanche run's grammar point, by id, from a PLAY link. */
  grammar: string | null;
  /** A practice duel's direction, over the remembered one. */
  way: Direction | null;
}) {
  const router = useRouter();
  const { difficulty, difficultyFor, direction } = useSettings();
  const onBack = () => goBack(router, "/arcade");
  const pack = use(loadPack(packId));
  const speaks = useSpeaks(pack.meta.target.code);
  const book = useArcadeBook(packId);
  // Avalanche run and Dance-off deal the arcade's words (#1247); a practice duel its own items.
  const arcade =
    practice == null &&
    (minigameId === "typing-race" || minigameId === "listening")
      ? book.arcade
      : undefined;

  // A pack with nothing for this minigame to ask never deals a round, and
  // Listening and Ticket office need a voice; one a browser lists later is
  // used then, and until then they show what they would say.
  if (!minigamesFor(pack, speaks || VOICES_COME_LATE).includes(minigameId)) {
    return <Redirect href="/arcade" />;
  }

  if (minigameId === "typing-race") {
    return (
      <StartHeld value={book.waiting}>
        <RaceScreen
          pack={pack}
          difficulty={difficultyFor("typing-race")}
          book={book.arcade}
          point={playedGrammar(pack, grammar)}
          onBack={onBack}
        />
      </StartHeld>
    );
  }

  if (minigameId === "numbers") {
    return (
      <TicketOfficeScreen
        pack={pack}
        difficulty={difficultyFor("numbers")}
        onBack={onBack}
      />
    );
  }

  return (
    // Only Dance-off on the ARCADE list deals from the Wordbook, so only it waits.
    <StartHeld value={arcade !== undefined && book.waiting}>
      <Duel
        pack={pack}
        minigameId={minigameId}
        // Listening on the ARCADE list plays its own difficulty; a practice duel the shared one.
        difficulty={
          minigameId === "listening" && practice == null
            ? difficultyFor("listening")
            : difficulty
        }
        direction={way ?? direction}
        book={arcade}
        onBack={onBack}
        practice={practice}
      />
    </StartHeld>
  );
}
