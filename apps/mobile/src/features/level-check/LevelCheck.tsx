import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { useNoHeldEnter } from "@/lib/useNoHeldEnter";

import { BandStep } from "./BandStep";
import { LevelBar, type LevelPlace } from "./LevelBar";
import { QuickStep } from "./QuickStep";
import { ResultStep } from "./ResultStep";
import { ScriptStep } from "./ScriptStep";
import { StepScroll } from "./StepScroll";
import { TopicCheck } from "./TopicCheck";
import { useLevelCheck } from "./useLevelCheck";
import { WhereStep } from "./WhereStep";

/**
 * The level check (#792, board Lv59BPhone; the web's #769 and #790): CAN
 * YOU READ …? on a pack not written in latin letters, WHERE ARE YOU?, the
 * word bands, the quick check and the result, which sets the shared
 * difficulty and the word level on this device (#1247) and starts the
 * game over nudges, then
 * TOPICS YOU KNOW? on a pack that offers topics (#1039), which saves the
 * words its topic bands prove to the account. SKIP
 * or the end remember the device has had it; `onDone` then leaves (the
 * first screen shows the hub by itself). Suspends until the pack's words
 * and made-up words have loaded (`useLevelCheck`).
 */
export function LevelCheck({
  packId,
  place,
  onDone,
}: {
  packId: string;
  place: LevelPlace;
  /** After BACK or the end of a retake; the first screen needs none. */
  onDone?: () => void;
}) {
  const t = useTranslations();
  const check = useLevelCheck(packId, onDone);
  const { pack, deck, state, dispatch, script, leaving } = check;

  useNoHeldEnter();

  return (
    <Screen>
      <LevelBar
        step={state.step}
        scriptAsked={script !== null}
        topicsFollow={check.topicsFollow}
        place={place}
        busy={leaving}
        // BACK on a retake leaves as it is; SKIP also marks the check had.
        onBack={() => (place === "retake" ? onDone?.() : check.finish(null))}
      />
      {state.step === "topics" ? (
        <TopicCheck
          deck={{ ...deck, madeUp: state.madeUpLeft }}
          difficulty={state.difficulty}
          busy={leaving}
          onLeave={check.leave}
          onBack={() => dispatch("back")}
        />
      ) : (
        <StepScroll key={state.step === "band" ? state.band : state.step}>
          {state.step === "script" && script !== null && (
            <ScriptStep
              pack={pack}
              script={script}
              onContinue={check.readScript}
            />
          )}
          {state.step === "where" && (
            <WhereStep
              pack={pack}
              where={check.where}
              asked={script !== null}
              onPick={check.setWhere}
              onContinue={check.begin}
            />
          )}
          {state.step === "band" && (
            <BandStep
              pack={pack}
              name={t(`levelCheck.bands.${state.band}`)}
              wordsLabel={t("levelCheck.bandWords", { n: state.band })}
              tiles={state.tiles}
              tapped={state.tapped}
              onToggle={(id) => dispatch({ type: "toggle", id })}
              onNext={() => dispatch({ type: "next" })}
            />
          )}
          {state.step === "quick" && (
            <QuickStep
              pack={pack}
              state={state}
              onAnswer={(option) => dispatch({ type: "answer", option })}
            />
          )}
          {state.step === "result" && (
            <ResultStep
              state={state}
              topicsFollow={check.topicsFollow}
              onStart={check.start}
            />
          )}
        </StepScroll>
      )}
    </Screen>
  );
}
