"use client";

import { ROAD_SIGNS } from "@fluency-arcade/core/config/roadSigns";
import type { RoadSignsState } from "@fluency-arcade/core/features/road-signs/roadSigns";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useFormatter, useTranslations } from "next-intl";
import type { CSSProperties } from "react";

import { ArcadeCountdown } from "@/features/duel/ArcadeCountdown";

import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import { FeedbackBand } from "../duel/FeedbackBand";
import { Sign } from "./Sign";

import game from "../duel/game.module.css";
import r from "./roadSigns.module.css";

/** How Stik rides: parked before GO, riding, a wheelie for a right answer, a wobble for a miss, and a wobble to a stop for the miss that ends the run. */
type Ride = "parked" | "ride" | "wheelie" | "wobble" | "stopped";

function rideOf({
  phase,
  outcome,
}: Pick<RoadSignsState, "phase" | "outcome">): Ride {
  if (phase === "idle" || phase === "countdown") {
    return "parked";
  }

  if (phase !== "resolving" || !outcome) {
    return "ride";
  }

  if (outcome.loser === "rival") {
    return "wheelie";
  }

  return outcome.gameOver ? "stopped" : "wobble";
}

/** The road's dashes pass once in this long at stage 1's sign time, and faster as the sign time shortens. */
const ROAD_MS = 640;

/** Stik on his scooter, with the sparks of a wheelie or the cone a wobble sends flying. Keyed by the outcome, so the same one twice plays twice. */
function Rider({ ride, fxKey }: { ride: Ride; fxKey: number }) {
  return (
    <span key={fxKey} className={r.rider} aria-hidden="true">
      <span className={`${r.scooter} ${r[ride]}`} />
      {ride === "wheelie" && <span className={r.sparks} />}
      {(ride === "wobble" || ride === "stopped") && <span className={r.cone} />}
    </span>
  );
}

/** The card after an outcome, where the sign stood: the word over its meaning. */
function OutcomeCard({
  state,
}: {
  state: Pick<RoadSignsState, "phase" | "outcome" | "round" | "fxKey">;
}) {
  const { phase, outcome, round, fxKey } = state;

  return (
    <div className={r.cardSlot} role="status">
      {phase === "resolving" && outcome && (
        <span key={fxKey} className={r.card}>
          <LangSpan t={round.prompt} className={r.cardWord} />
          <LangSpan t={round.reveal} className={r.cardMeaning} />
        </span>
      )}
    </div>
  );
}

/** Game over's strip over the result: the road standing still, Stik's scooter parked on it. */
export function RoadStrip() {
  return (
    <div
      className={`${game.overStrip} ${r.scene} ${r.strip}`}
      aria-hidden="true"
    >
      <div className={r.stage}>
        <span className={r.art}>
          <span className={r.sea} />
          <span className={r.sand} />
          <span className={r.palms} />
          <span className={r.road} />
          <span className={r.dashes} />
          <span className={r.kerb} />
        </span>
        <Rider ride="parked" fxKey={0} />
      </div>
    </div>
  );
}

/**
 * The seaside road (#1318): sky and clouds, the sea, sand with palms, the
 * road and its kerb, Stik on his scooter a third of the way along, and the
 * sign in the middle. The road runs from GO, faster as the sign time
 * shortens; the chip shows the sign time now. A picture, but for the sign,
 * the card and the STAGE band.
 */
export function RoadScene({
  state,
  showing,
  pack,
}: {
  state: RoadSignsState;
  /** Goes up when a sign is shown again, having passed in a hidden tab. */
  showing: number;
  pack: PackShell;
}) {
  const t = useTranslations();
  const format = useFormatter();
  const { phase, outcome, step, turn, round, signMs, count, fxKey } = state;
  const waiting = phase === "idle" || phase === "countdown";
  const resolving = phase === "resolving" && outcome != null;
  const seconds = format.number(signMs / 1000, { maximumFractionDigits: 2 });
  const start = ROAD_SIGNS.signMs[state.difficulty].startMs;
  const vars = {
    "--sign-ms": `${signMs}ms`,
    "--road-ms": `${Math.round((ROAD_MS * signMs) / start)}ms`,
  } as CSSProperties;
  // The road stands still before GO and once the last heart has broken.
  const running = !waiting && !outcome?.gameOver;

  return (
    <div className={`${r.scene} ${running ? r.running : ""}`} style={vars}>
      <div className={r.stage}>
        <span className={r.art} aria-hidden="true">
          <span className={r.clouds} />
          <span className={r.sea} />
          <span className={r.sand} />
          <span className={r.palms} />
          <span className={r.road} />
          <span className={r.dashes} />
          <span className={r.kerb} />
          {resolving && outcome.loser === "rival" && (
            <span key={fxKey} className={r.laneFlash} />
          )}
          {resolving && outcome.stageCleared && (
            <span className={r.speedLines} />
          )}
        </span>
        {/* From the countdown on: the ready screen's START and chips have that corner on a phone. */}
        {phase !== "idle" && (
          <span
            className={r.chip}
            role="img"
            aria-label={t("roadSigns.signTimeAria", { seconds })}
          >
            {t("roadSigns.signTime", { seconds })}
          </span>
        )}
        {waiting && <Sign word={null} />}
        {phase === "playing" && step === "sign" && (
          <Sign
            key={`${state.rounds.length}-${turn}-${showing}`}
            word={round.prompt}
            second={turn > 0}
          />
        )}
        <Rider ride={rideOf(state)} fxKey={fxKey} />
        <OutcomeCard state={state} />
        <div className={game.countdownLive} role="status" aria-live="assertive">
          {phase === "countdown" && <ArcadeCountdown count={count} />}
        </div>
        {/* The card names a right or wrong sign; the band is for the stage it clears. */}
        <div className={r.band}>
          <FeedbackBand
            state={outcome?.stageCleared ? state : { ...state, outcome: null }}
            pack={pack}
          />
        </div>
      </div>
    </div>
  );
}
