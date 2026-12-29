import { RED_PEN_ID } from "@fluency-arcade/core/config/game";
import { redPenRecord } from "@fluency-arcade/core/features/red-pen/redPenRecord";
import type { RedPenState } from "@fluency-arcade/core/features/red-pen/redPenRun";
import { missedStudyIds } from "@fluency-arcade/core/features/study/studySets";
import { missesOf, padScore } from "@fluency-arcade/core/game/duel";
import type { ArcadeBook, Difficulty } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { PenChips } from "@/features/arcade/GameChips";
import { ReadyLayer } from "@/features/arcade/ReadyLayer";
import { coachRounds, runToSave } from "@/features/duel/accountSaves";
import { DuelFrame } from "@/features/duel/DuelFrame";
import { GameOverPanel } from "@/features/duel/GameOverPanel";
import { Hud } from "@/features/duel/Hud";
import { HurtFlash } from "@/features/duel/HurtFlash";
import { useGameBack } from "@/features/duel/useGameBack";
import { useSaveGame } from "@/features/duel/useSaveGame";
import { LevelNudge } from "@/features/level-check/LevelNudge";
import { useWide } from "@/lib/WideScreen";

import { RedPenAnswer } from "./RedPenAnswer";
import { RedPenBoard } from "./RedPenBoard";
import { RedPenReview } from "./RedPenReview";
import { RedPenScene } from "./RedPenScene";
import { RedPenStrip } from "./RedPenStrip";
import { useRedPen } from "./useRedPen";

/**
 * A Red pen run in the duel frame (#1453, the web's `RedPenRun`): the HUD,
 * the classroom with its chalkboard and the answer row, or game over in
 * their place. The account keeps the run in its word history as a Gap Guard
 * duel, and its best under the game's own id.
 */
export function RedPenScreen({
  pack,
  difficulty,
  book,
  best,
  onBack,
}: {
  pack: LanguagePack;
  difficulty: Difficulty;
  /** What the run deals from (#1247). */
  book: ArcadeBook;
  /** The account's best in this pack; null until it is read, or when that read failed. */
  best: number | null;
  onBack: () => void;
}) {
  const packId = pack.meta.id;
  const { state, fuseLit, start, ready, tap, allGood, fix, onSaveStep } =
    useRedPen(pack, difficulty, book, best);
  const { phase, hurtKey } = state;
  const over = phase === "gameOver";
  const { leave, retry } = useSaveGame(
    { startedAt: state.startedAt, played: state.rounds.length > 0, over },
    (queryClient, endedAt) =>
      runToSave(queryClient, { packId, gameId: RED_PEN_ID }, state, (id) =>
        redPenRecord(id, packId, state, endedAt),
      ),
    onSaveStep,
  );
  const { back, label } = useGameBack(phase, true, onBack, () => {
    leave();
    ready();
  });

  return (
    <Screen game>
      {/* No jolt: a miss shakes the chalkboard itself, not the whole frame. */}
      <DuelFrame
        onBack={back}
        backLabel={label}
        scroll={over ? "fixed" : "grow"}
      >
        <Hud state={state} arcade combo />
        {over ? (
          <RedPenGameOver
            state={state}
            pack={pack}
            onStart={start}
            onRetrySave={retry}
          />
        ) : (
          <>
            <RedPenScene state={state}>
              {(layout) => (
                <RedPenBoard
                  state={state}
                  fuseLit={fuseLit}
                  layout={layout}
                  onTap={tap}
                />
              )}
            </RedPenScene>
            <RedPenAnswer
              state={state}
              pack={pack}
              onAllGood={allGood}
              onFix={fix}
            />
          </>
        )}
        {phase === "idle" && (
          <ReadyLayer onStart={start} settings={<PenChips />} />
        )}
      </DuelFrame>
      {hurtKey > 0 && <HurtFlash key={hurtKey} />}
    </Screen>
  );
}

/** Game over: the classroom without its board over the shared panel, with the score and the stage reached and the missed sentences to review. */
function RedPenGameOver({
  state,
  pack,
  onStart,
  onRetrySave,
}: {
  state: RedPenState;
  pack: LanguagePack;
  onStart: () => void;
  onRetrySave: () => void;
}) {
  const t = useTranslations();
  const { rounds } = state;
  const misses = missesOf(rounds);
  const strip = useWide()?.strip ?? true;

  return (
    <>
      {strip && <RedPenStrip />}
      <GameOverPanel
        state={state}
        from={RED_PEN_ID}
        pack={pack}
        onStart={onStart}
        onRetrySave={onRetrySave}
        result={t("redPen.result", {
          score: padScore(state.score),
          stage: state.stage,
        })}
        nudge={
          <LevelNudge
            game={RED_PEN_ID}
            rounds={rounds.length}
            right={rounds.length - misses.length}
          />
        }
        review={{
          list: <RedPenReview misses={misses} />,
          itemIds: missedStudyIds(
            pack,
            misses.map((m) => m.round.itemId),
          ),
          rounds: coachRounds(state),
        }}
      />
    </>
  );
}
