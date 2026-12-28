import {
  TICKET_OFFICE_DUEL_SOUNDS,
  ticketOfficeSounds,
} from "@fluency-arcade/core/features/sound/arcadeDuelSounds";
import { missesOf, padScore } from "@fluency-arcade/core/game/duel";
import type { Difficulty } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { NumbersChips } from "@/features/arcade/GameChips";
import { ReadyLayer } from "@/features/arcade/ReadyLayer";
import { bestQuery } from "@/features/duel/accountSaves";
import { DuelFrame } from "@/features/duel/DuelFrame";
import { GameOverPanel } from "@/features/duel/GameOverPanel";
import { Hud } from "@/features/duel/Hud";
import { HurtFlash } from "@/features/duel/HurtFlash";
import { useGameBack } from "@/features/duel/useGameBack";
import { useSaveDuel } from "@/features/duel/useSaveGame";
import { LevelNudge } from "@/features/level-check/LevelNudge";
import { useSoloDuel } from "@/game/useSoloDuel";

import { ClosedOffice } from "./ClosedOffice";
import { numbersRules } from "./numbersRules";
import { TicketOffice } from "./TicketOffice";
import { ticketReview } from "./TicketReview";

const SOUNDS = { pick: ticketOfficeSounds, names: TICKET_OFFICE_DUEL_SOUNDS };

/**
 * Ticket office on the ARCADE list: the ready screen, the rounds and game
 * over, in the duel frame, at the game's own difficulty, which sets how
 * it is answered (#1248). Its number prompts
 * aren't pack items, so it keeps only an account's best score: no word
 * history, comebacks or STUDY MISSED.
 */
export function TicketOfficeScreen({
  pack,
  difficulty,
  onBack,
}: {
  pack: LanguagePack;
  difficulty: Difficulty;
  onBack: () => void;
}) {
  const t = useTranslations();
  const packId = pack.meta.id;
  const { data: best = null } = useQuery(bestQuery(packId, "numbers"));
  const { state, fuseLit, start, ready, submit, spoken, onSaveStep } =
    useSoloDuel(
      pack,
      numbersRules,
      // Number prompts are said in the target language and answered in digits: no direction.
      { direction: "toTarget", difficulty },
      best,
      { sounds: SOUNDS },
    );
  const served = state.rounds.length - missesOf(state.rounds).length;

  const { leave, retry } = useSaveDuel(
    { packId, minigameId: "numbers", direction: null },
    state,
    onSaveStep,
  );
  const { back, label } = useGameBack(state.phase, true, onBack, () => {
    leave();
    ready();
  });

  return (
    <Screen game>
      <DuelFrame onBack={back} backLabel={label} jolt={state.hurtKey}>
        <Hud state={state} arcade combo />
        {state.phase === "gameOver" ? (
          <>
            <ClosedOffice state={state} />
            <GameOverPanel
              state={state}
              from="numbers"
              pack={pack}
              onStart={start}
              onRetrySave={retry}
              result={t("numbers.result", {
                score: padScore(state.score),
                served,
              })}
              nudge={
                <LevelNudge
                  game="numbers"
                  rounds={state.rounds.length}
                  right={served}
                />
              }
              review={ticketReview(state, pack)}
            />
          </>
        ) : (
          <>
            <TicketOffice
              state={state}
              pack={pack}
              fuseLit={fuseLit}
              onSubmit={submit}
              onSpoken={spoken}
            />
            {state.phase === "idle" && (
              <ReadyLayer onStart={start} settings={<NumbersChips />} />
            )}
          </>
        )}
      </DuelFrame>
      {state.hurtKey > 0 && <HurtFlash key={state.hurtKey} />}
    </Screen>
  );
}
