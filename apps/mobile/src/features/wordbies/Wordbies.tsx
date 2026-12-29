import type { WordbiesState } from "@fluency-arcade/core/features/wordbies/wordbies";
import { wordbiesMode } from "@fluency-arcade/core/features/wordbies/wordbiesMode";
import { choicesRead } from "@fluency-arcade/core/game/minigames/multiple-choice/multipleChoiceRounds";
import {
  answerLang,
  type ArcadeBook,
  type Difficulty,
  type Direction,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { WordbiesChips } from "@/features/arcade/GameChips";
import { ReadyLayer } from "@/features/arcade/ReadyLayer";
import { wordbiesToSave } from "@/features/duel/accountSaves";
import { DuelFrame } from "@/features/duel/DuelFrame";
import { missedQuery } from "@/features/duel/duelReads";
import { HurtFlash } from "@/features/duel/HurtFlash";
import { useGameBack } from "@/features/duel/useGameBack";
import { useSaveGame } from "@/features/duel/useSaveGame";
import { useWide } from "@/lib/WideScreen";

import { useWordbies } from "./useWordbies";
import { WordbiesAnswer } from "./WordbiesAnswer";
import { WordbiesGameOver } from "./WordbiesGameOver";
import { WordbiesHud } from "./WordbiesHud";
import { WordbiesOverlay } from "./WordbiesOverlay";
import { WordbiesScene } from "./WordbiesScene";

/**
 * A Wordbies run in the duel frame (round 53, `Wd53AApp`; round 74's
 * frame): the HUD row with BACK and sound at its ends and the wave bar, the
 * graveyard and the answer strip (EASY's picks, else the input) on the board, or game over in their place.
 * In a browser it is laid out for a desktop, as the website's (#1541).
 * The run keeps the account's best score and word history, and its missed
 * items this way come in early (read again once a run is saved). `best` is
 * the account's best in this pack; null until it is read, or when that read
 * failed.
 */
export function Wordbies({
  pack,
  difficulty,
  direction,
  book,
  best,
  onBack,
}: {
  pack: LanguagePack;
  difficulty: Difficulty;
  direction: Direction;
  /** What the run deals from (#1247). */
  book: ArcadeBook;
  best: number | null;
  onBack: () => void;
}) {
  const t = useTranslations();
  const wide = useWide() !== null;
  const packId = pack.meta.id;
  const { data: missed } = useQuery(missedQuery(packId, [direction]));
  const { state, start, ready, answer, room, onSaveStep } = useWordbies(
    pack,
    difficulty,
    direction,
    book,
    best,
    missed,
  );
  const { phase, hurtKey } = state;
  const { leave, retry } = useSaveGame(
    {
      startedAt: state.startedAt,
      played: state.rounds.length > 0,
      over: phase === "gameOver",
    },
    (queryClient, endedAt) =>
      wordbiesToSave(queryClient, packId, direction, state, endedAt),
    onSaveStep,
  );
  const { back, label } = useGameBack(phase, true, onBack, () => {
    leave();
    ready();
  });

  return (
    <Screen game>
      <DuelFrame
        jolt={hurtKey}
        onBack={back}
        backLabel={label ?? t("wordbies.backAria")}
        // A desktop's window can be too low for the scene's least height. A phone's is held to the screen, never without a scroll: a window resized across 600 keeps what is typed.
        scroll={wide && phase !== "gameOver" ? "grow" : "fixed"}
      >
        <WordbiesHud state={state} />
        {phase === "gameOver" ? (
          <WordbiesGameOver
            state={state}
            pack={pack}
            onStart={start}
            onRetrySave={retry}
          />
        ) : (
          <WordbiesPlay
            state={state}
            pack={pack}
            difficulty={difficulty}
            direction={direction}
            onStart={start}
            onAnswer={answer}
            onRoom={room}
          />
        )}
      </DuelFrame>
      {hurtKey > 0 && <HurtFlash key={hurtKey} />}
    </Screen>
  );
}

/** Until game over: the graveyard, the answer strip and, before the first run, the ready screen. */
function WordbiesPlay({
  state,
  pack,
  difficulty,
  direction,
  onStart,
  onAnswer,
  onRoom,
}: {
  state: WordbiesState;
  pack: LanguagePack;
  difficulty: Difficulty;
  direction: Direction;
  onStart: () => void;
  onAnswer: (given: string) => void;
  onRoom: ReturnType<typeof useWordbies>["room"];
}) {
  const { phase } = state;
  const lang = answerLang(
    direction === "toTarget" ? pack.meta.target : pack.meta.base,
  );

  return (
    <>
      <WordbiesScene
        state={state}
        overlay={<WordbiesOverlay state={state} />}
        onRoom={onRoom}
      />
      <WordbiesAnswer
        // The ready screen shows the chip's difficulty; a run, its own.
        mode={phase === "idle" ? wordbiesMode(difficulty) : state.mode}
        state={state}
        answerLang={lang}
        read={choicesRead(pack, direction)}
        onAnswer={onAnswer}
      />
      {phase === "idle" && (
        <ReadyLayer
          onStart={onStart}
          settings={<WordbiesChips pack={pack} />}
        />
      )}
    </>
  );
}
