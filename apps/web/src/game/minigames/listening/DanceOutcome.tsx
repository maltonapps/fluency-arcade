import { dealtFuse, type DuelState } from "@fluency-arcade/core/game/duel";
import { beatsPerMinute } from "@fluency-arcade/core/game/minigames/listening/danceOff";
import type { Outcome } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";

import {
  LangSpan,
  wordBreakStyle,
  WordWithReading,
} from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import type { Translator } from "@fluency-arcade/web-ui/i18n/translator.ts";

import { at, DanceSprite } from "./DanceSprite";

import d from "./danceOff.module.css";

/** The beats sheet's burst frame: sparks on a right answer. */
const BURST = 8;

/** The beat's BPM now, or the next stage's (at this round's answer time) while the STAGE band shows (`next`). */
export const nextBeat = (state: DuelState, next: boolean) =>
  beatsPerMinute(
    next
      ? dealtFuse(state.minigame, state.stage + 1, state.round)
      : state.fuseMs,
  );

/** The word over Stik's head: POINT! (or COMEBACK), MISS, or LATE when the note got there first. */
function popOf(outcome: Outcome, t: Translator) {
  if (outcome.loser === "rival") {
    return {
      label: outcome.comeback ? t("comeback") : t("danceOff.point"),
      tone: outcome.comeback ? d.popGold : d.popRight,
    };
  }

  return {
    label:
      outcome.reason === "timeout" ? t("danceOff.late") : t("danceOff.miss"),
    tone: d.popMiss,
  };
}

/** STAGE n over the floor as a stage clears: the beat before and after. */
function StageBand({ state }: { state: DuelState }) {
  const t = useTranslations();

  const from = nextBeat(state, false);
  const to = nextBeat(state, true);

  return (
    <span className={d.band}>
      <span className={d.bandTitle}>
        {t("arcade.stage", { stage: state.stage + 1 })}
      </span>
      <span className={d.bandLine}>
        {from === to
          ? t("danceOff.sameBeat", { bpm: to })
          : t("danceOff.fasterBeat", { from, to })}
      </span>
    </span>
  );
}

/**
 * A round's outcome on the floor: the word over Stik (with sparks on a
 * right answer), and what was said written on a card with its meaning, or
 * the STAGE band in its place when it clears a stage (board Dn62FStage*):
 * the box under the floor still shows the word.
 */
export function DanceOutcome({ state }: { state: DuelState }) {
  const t = useTranslations();

  const { phase, outcome } = state;

  if (phase !== "resolving" || !outcome) {
    return null;
  }

  const right = outcome.loser === "rival";
  const pop = popOf(outcome, t);

  return (
    <>
      {right && (
        <>
          <DanceSprite sheet={d.beat} x={100} y={50} pose={{ frame: BURST }} />
          <DanceSprite sheet={d.beat} x={150} y={44} pose={{ frame: BURST }} />
        </>
      )}
      <span
        className={`${d.at} ${d.pop} ${pop.tone}`}
        style={at(132, 61)}
        aria-hidden="true"
      >
        {pop.label}
      </span>
      {outcome.stageCleared ? (
        <StageBand state={state} />
      ) : (
        <WordCard state={state} right={right} />
      )}
    </>
  );
}

/** What was said, written on a card with its meaning: teal when right. */
function WordCard({ state, right }: { state: DuelState; right: boolean }) {
  const { round } = state;

  return (
    <span
      className={`${d.at} ${d.card} ${right ? d.cardRight : ""}`}
      style={at(198, 58)}
    >
      <span
        className={d.cardWord}
        lang={round.prompt.lang}
        dir={round.prompt.dir}
        style={wordBreakStyle(round.prompt)}
      >
        <WordWithReading
          text={round.prompt.text}
          reading={round.prompt.reading}
        />
      </span>
      {round.translation && (
        <LangSpan t={round.translation} className={d.cardMeaning} />
      )}
    </span>
  );
}
