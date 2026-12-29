import { avalancheView } from "@fluency-arcade/core/game/minigames/typing-race/avalancheView";
import type { ArcadeBook, Difficulty } from "@fluency-arcade/core/game/types";
import type {
  GrammarItem,
  LanguagePack,
} from "@fluency-arcade/core/packs/types";

import { Screen } from "@/components/Screen";
import { RaceChips } from "@/features/arcade/GameChips";
import { ReadyLayer } from "@/features/arcade/ReadyLayer";
import { DuelFrame } from "@/features/duel/DuelFrame";
import { SceneCountdown } from "@/features/duel/SceneCountdown";
import { useGameBack } from "@/features/duel/useGameBack";
import { useWide, WideScreen } from "@/lib/WideScreen";

import { AvalancheScene } from "./AvalancheScene";
import { RaceBoard } from "./RaceBoard";
import { RaceGameOver } from "./RaceGameOver";
import { RaceHud } from "./RaceHud";
import { RaceGhost } from "./RacePage";
import { useRace } from "./useRace";
import { useRaceSounds } from "./useRaceSounds";

/**
 * A Typing race run as Avalanche run (round 61 option A, in round 74's
 * frame): the HUD, the snowy scene with Stik chased by the wave, and the
 * text under it; START over its settings chips on the still scene before,
 * game over after. The run counts in the account's word history and best
 * scores. The frame scrolls when the keyboard leaves less than the scene's
 * least and two lines of text. In a browser it is laid out for a desktop, as
 * the website's (#1525).
 */
export function RaceScreen(props: RaceProps) {
  return (
    <WideScreen>
      <Race {...props} />
    </WideScreen>
  );
}

interface RaceProps {
  pack: LanguagePack;
  difficulty: Difficulty;
  /** What the run deals from (#1247). */
  book: ArcadeBook;
  /** The grammar point a PLAY link asked for, where the pack offers it. */
  point: GrammarItem | undefined;
  onBack: () => void;
}

function Race({ pack, difficulty, book, point, onBack }: RaceProps) {
  const wide = useWide();
  const {
    state,
    now,
    secondsSurvived,
    start,
    retrySave,
    toReady,
    type,
    enter,
  } = useRace(pack, difficulty, book, point?.id);
  const { phase } = state;
  const view = avalancheView(state, difficulty, now);

  useRaceSounds(state, view.chase, now);
  const { back, label } = useGameBack(phase, true, onBack, toReady);

  return (
    <Screen game>
      <DuelFrame
        onBack={back}
        backLabel={label}
        scroll={phase === "gameOver" ? "fixed" : "grow"}
      >
        {/* A desktop's game over has no HUD, as on the website. */}
        {!(wide && phase === "gameOver") && (
          <RaceHud state={state} now={now} secondsSurvived={secondsSurvived} />
        )}
        {phase === "gameOver" ? (
          <RaceGameOver
            state={state}
            seconds={secondsSurvived}
            pack={pack}
            onStart={start}
            onRetrySave={retrySave}
          />
        ) : (
          <AvalancheScene view={view} still={phase !== "playing"}>
            {wide && phase === "countdown" && (
              <SceneCountdown count={state.count} />
            )}
          </AvalancheScene>
        )}
        {phase === "idle" ? (
          <>
            <RaceGhost />
            <ReadyLayer
              onStart={start}
              settings={<RaceChips pack={pack} point={point} />}
            />
          </>
        ) : (
          phase !== "gameOver" && (
            <RaceBoard
              state={state}
              pack={pack}
              onType={type}
              onEnter={enter}
            />
          )
        )}
      </DuelFrame>
    </Screen>
  );
}
