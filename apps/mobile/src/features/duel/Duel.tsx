import {
  type DuelState,
  missesOf,
  padScore,
} from "@fluency-arcade/core/game/duel";
import {
  beatsPerMinute,
  bestCombo,
} from "@fluency-arcade/core/game/minigames/listening/danceOff";
import { duelDirection } from "@fluency-arcade/core/game/minigames/shared/ids";
import type {
  ArcadeBook,
  Difficulty,
  Direction,
  MinigameOptions,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { ListeningChips } from "@/features/arcade/GameChips";
import { LevelNudge } from "@/features/level-check/LevelNudge";
import { DanceScene } from "@/game/minigames/listening/DanceScene";
import { minigameName } from "@/game/minigames/minigameName";
import type { MobileRoundMinigameId } from "@/game/minigames/mobileMinigames";
import { WideScreen } from "@/lib/WideScreen";

import { DuelBoard } from "./DuelBoard";
import { DuelFrame } from "./DuelFrame";
import { GameOverPanel } from "./GameOverPanel";
import { Hud } from "./Hud";
import { HurtFlash } from "./HurtFlash";
import { NamePlate } from "./NamePlate";
import { useAccountDuel } from "./useAccountDuel";
import { useGameBack } from "./useGameBack";
import { useSaveDuel } from "./useSaveGame";

/** The minigames laid out for a desktop: the rest stay at a phone's width there. */
const WIDE: readonly MobileRoundMinigameId[] = [
  "word-strike",
  "gap-guard",
  "multiple-choice",
  "matching-pairs",
  "sentence-building",
];

interface DuelProps {
  pack: LanguagePack;
  minigameId: MobileRoundMinigameId;
  difficulty: Difficulty;
  /** Word Strike's; the other minigames ask their own way round. */
  direction: Direction;
  /** What Dance-off on the ARCADE list deals from (#1247); absent for every other duel. */
  book?: ArcadeBook;
  onBack: () => void;
  /** The items a practice duel asks; null for a duel of the whole pool. */
  practice?: readonly string[] | null;
}

/**
 * One duel: the ready screen, the rounds and game over, in the duel frame.
 * Listening plays as Dance-off (#1118): an arcade game's HUD, its sounds,
 * and game over's floor over the panel with its result.
 * It counts in the account's word history and best scores. A practice duel (`practice`, a study deck's items)
 * still counts in word history, but has no best score: PRACTICE takes its
 * place. In a browser the minigames in `WIDE` are laid out for a desktop, as
 * the website's (#1534).
 */
export const Duel = (props: DuelProps) =>
  WIDE.includes(props.minigameId) ? (
    <WideScreen frame="duel">
      <DuelGame {...props} />
    </WideScreen>
  ) : (
    <DuelGame {...props} />
  );

function DuelGame({
  pack,
  minigameId,
  difficulty,
  direction,
  book,
  onBack,
  practice = null,
}: DuelProps) {
  const t = useTranslations();
  const packId = pack.meta.id;
  const dance = minigameId === "listening";
  // Dance-off as an arcade game has its chips on the ready screen; a practice duel has none.
  const arcade = dance && practice == null;
  const opts: MinigameOptions = { direction, difficulty, arcade: book };
  const { answerBy, state, fuseLit, start, ready, submit, spoken, onSaveStep } =
    useAccountDuel(pack, minigameId, opts, practice);

  const { leave, retry } = useSaveDuel(
    {
      packId,
      minigameId,
      direction: duelDirection(minigameId, direction),
      answerBy,
    },
    state,
    onSaveStep,
  );
  // Dance-off on the ARCADE list steps back to its settings; a practice duel has none.
  const { back, label } = useGameBack(state.phase, arcade, onBack, () => {
    leave();
    ready();
  });

  return (
    <Screen game>
      <DuelFrame
        onBack={back}
        backLabel={label}
        jolt={state.hurtKey}
        scroll={
          dance ? (state.phase === "gameOver" ? "fixed" : "grow") : undefined
        }
      >
        <NamePlate name={minigameName(t, minigameId).toUpperCase()} />
        <Hud state={state} arcade={dance} />
        {state.phase === "gameOver" ? (
          <DuelOver
            state={state}
            pack={pack}
            arcade={arcade}
            onStart={start}
            onRetrySave={retry}
          />
        ) : (
          <DuelBoard
            state={state}
            pack={pack}
            minigameId={minigameId}
            fuseLit={fuseLit}
            onStart={start}
            onSubmit={submit}
            onSpoken={spoken}
            ready={arcade && <ListeningChips pack={pack} opts={opts} />}
          />
        )}
      </DuelFrame>
      {state.hurtKey > 0 && <HurtFlash key={state.hurtKey} />}
    </Screen>
  );
}

/**
 * Game over: Dance-off's floor over the panel, with its score, stage, best
 * combo and beat in the score's place, and the level check's nudge for an
 * `arcade` game, not a practice duel.
 */
function DuelOver({
  state,
  pack,
  arcade,
  onStart,
  onRetrySave,
}: {
  state: DuelState;
  pack: LanguagePack;
  arcade: boolean;
  onStart: () => void;
  onRetrySave: () => void;
}) {
  const t = useTranslations();
  const dance = state.minigame === "listening";

  return (
    <>
      {dance && <DanceScene state={state} />}
      <GameOverPanel
        state={state}
        from={state.minigame}
        pack={pack}
        onStart={onStart}
        onRetrySave={onRetrySave}
        result={
          dance
            ? t("danceOff.result", {
                score: padScore(state.score),
                stage: state.stage,
              })
            : undefined
        }
        resultLine={
          dance
            ? t("danceOff.resultBeat", {
                combo: bestCombo(state.rounds),
                bpm: beatsPerMinute(state.fuseMs),
              })
            : undefined
        }
        nudge={
          // Only Dance-off is an arcade game here; a practice duel has no difficulty of its own.
          arcade && (
            <LevelNudge
              game="listening"
              rounds={state.rounds.length}
              right={state.rounds.length - missesOf(state.rounds).length}
            />
          )
        }
      />
    </>
  );
}
