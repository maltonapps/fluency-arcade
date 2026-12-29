import { ROAD_SIGNS_ID } from "@fluency-arcade/core/config/game";
import type { RoadSignsState } from "@fluency-arcade/core/features/road-signs/roadSigns";
import { roadSignsRecord } from "@fluency-arcade/core/features/road-signs/roadSignsRecord";
import { missesOf, padScore } from "@fluency-arcade/core/game/duel";
import type { ArcadeBook, Difficulty } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useFormatter, useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { SignChips } from "@/features/arcade/GameChips";
import { ReadyLayer } from "@/features/arcade/ReadyLayer";
import { runToSave } from "@/features/duel/accountSaves";
import { DuelFrame } from "@/features/duel/DuelFrame";
import { GameOverPanel } from "@/features/duel/GameOverPanel";
import { Hud } from "@/features/duel/Hud";
import { HurtFlash } from "@/features/duel/HurtFlash";
import { useGameBack } from "@/features/duel/useGameBack";
import { useSaveGame } from "@/features/duel/useSaveGame";
import { LevelNudge } from "@/features/level-check/LevelNudge";
import { useWide } from "@/lib/WideScreen";

import { RoadScene } from "./RoadScene";
import { RoadStrip } from "./RoadStrip";
import { SignAnswers } from "./SignAnswers";
import { useRoadSigns } from "./useRoadSigns";

/**
 * A Road signs run in the duel frame (#1452, the web's `RoadSignsRun`): the
 * HUD, the seaside road and the four answers, or game over in their place.
 * The account keeps the run in its word history as a Word Strike duel, and
 * its best under the game's own id.
 */
export function RoadSignsScreen({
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
  const { state, showing, fuseLit, start, ready, pick, onSaveStep } =
    useRoadSigns(pack, difficulty, book, best);
  const { phase, hurtKey } = state;
  const over = phase === "gameOver";
  const { leave, retry } = useSaveGame(
    { startedAt: state.startedAt, played: state.rounds.length > 0, over },
    (queryClient, endedAt) =>
      runToSave(queryClient, { packId, gameId: ROAD_SIGNS_ID }, state, (id) =>
        roadSignsRecord(id, packId, state, endedAt),
      ),
    onSaveStep,
  );
  const { back, label } = useGameBack(phase, true, onBack, () => {
    leave();
    ready();
  });

  return (
    <Screen game>
      <DuelFrame
        onBack={back}
        backLabel={label}
        jolt={hurtKey}
        scroll={over ? "fixed" : "grow"}
      >
        <Hud state={state} arcade combo />
        {over ? (
          <RoadGameOver
            state={state}
            pack={pack}
            onStart={start}
            onRetrySave={retry}
          />
        ) : (
          <>
            <RoadScene state={state} showing={showing} pack={pack} />
            <SignAnswers state={state} fuseLit={fuseLit} onPick={pick} />
          </>
        )}
        {phase === "idle" && (
          <ReadyLayer onStart={start} settings={<SignChips />} />
        )}
      </DuelFrame>
      {hurtKey > 0 && <HurtFlash key={hurtKey} />}
    </Screen>
  );
}

/**
 * Game over: the still road over the shared panel, with the score and the
 * stage reached, and FASTEST SIGN, the shortest sign time of a sign read
 * right, left out with none.
 */
function RoadGameOver({
  state,
  pack,
  onStart,
  onRetrySave,
}: {
  state: RoadSignsState;
  pack: LanguagePack;
  onStart: () => void;
  onRetrySave: () => void;
}) {
  const t = useTranslations();
  const format = useFormatter();
  const { fastestMs, rounds } = state;
  const strip = useWide()?.strip ?? true;

  return (
    <>
      {strip && <RoadStrip />}
      <GameOverPanel
        state={state}
        from={ROAD_SIGNS_ID}
        pack={pack}
        onStart={onStart}
        onRetrySave={onRetrySave}
        result={t("roadSigns.result", {
          score: padScore(state.score),
          stage: state.stage,
        })}
        detail={
          fastestMs == null
            ? undefined
            : t("roadSigns.fastest", {
                seconds: format.number(fastestMs / 1000, {
                  maximumFractionDigits: 2,
                }),
              })
        }
        nudge={
          <LevelNudge
            game={ROAD_SIGNS_ID}
            rounds={rounds.length}
            right={rounds.length - missesOf(rounds).length}
          />
        }
      />
    </>
  );
}
