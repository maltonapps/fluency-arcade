"use client";

import { stikReaction } from "@fluency-arcade/core/features/coach/stik";
import { type DuelState, scoredPoints } from "@fluency-arcade/core/game/duel";
import {
  queueAt,
  queueLength,
  travellerAt,
} from "@fluency-arcade/core/game/minigames/numbers/ticketOffice";
import { useTranslations } from "next-intl";

import { ArcadeCountdown } from "@/features/duel/ArcadeCountdown";

import { Stik } from "@fluency-arcade/web-ui/features/coach/Stik.tsx";

import type { PlayAreaProps } from "../../types";
import { Hatch } from "./Hatch";
import { Platform, Queue, TravellerSprite } from "./Platform";
import { BlankTicket, Ticket } from "./Ticket";
import { ClosedOffice } from "./TicketGameOver";

import g from "@/features/duel/game.module.css";

import styles from "./ticketOffice.module.css";

/**
 * Ticket office (round 63, option A final): Numbers played at a station
 * ticket kiosk. The platform over the ticket printing under it, from the
 * ready screen (the shutter down, the queue already waiting) to the last
 * round, then the kiosk closed as game over's picture over the shared panel.
 */
export function TicketOffice(props: PlayAreaProps) {
  return props.state.phase === "gameOver" ? (
    <ClosedOffice state={props.state} />
  ) : (
    <OpenOffice {...props} />
  );
}

/** The office from the ready screen to the last round. */
function OpenOffice({ state, fuseLit, onSubmit, onSpoken }: PlayAreaProps) {
  const { round, phase, outcome, rounds, fxKey } = state;
  // The round's number, so each round's ticket is fresh.
  const roundNo = rounds.length - (outcome ? 1 : 0);
  const waiting = phase === "idle" || phase === "countdown";
  const stik = stikReaction(state, fuseLit);

  return (
    <div className={styles.office}>
      <div
        className={`${styles.scene} ${phase === "countdown" ? styles.opening : ""}`}
      >
        <Platform
          shutter={waiting}
          stik={<Stik key={fxKey} pose={stik.pose} reactMs={stik.reactMs} />}
          people={
            <Travellers state={state} fuseLit={fuseLit} onSpoken={onSpoken} />
          }
        />
        <SceneBands state={state} />
      </div>
      <div className={`${styles.strip} ${waiting ? styles.ghost : ""}`}>
        <span className={styles.slot} aria-hidden="true" />
        {waiting ? (
          <BlankTicket round={round} />
        ) : (
          <Ticket
            round={round}
            roundNo={roundNo}
            phase={phase}
            outcome={outcome}
            onSubmit={onSubmit}
          />
        )}
      </div>
    </div>
  );
}

/**
 * On the platform: the queue, who waits at the shutter before the first
 * round, the one served last walking off, the traveller at the window (fresh
 * each round) and the points they brought.
 */
function Travellers({
  state,
  fuseLit,
  onSpoken,
}: Pick<PlayAreaProps, "state" | "fuseLit" | "onSpoken">) {
  const { phase, outcome, rounds, castSeed, stage } = state;
  const roundNo = rounds.length - (outcome ? 1 : 0);
  const waiting = phase === "idle" || phase === "countdown";
  const rush = phase === "resolving" && Boolean(outcome?.stageCleared);
  // At RUSH HOUR the next stage's longer queue is already here, impatient.
  const queueStage = rush ? stage + 1 : stage;

  return (
    <>
      <Queue
        travellers={queueAt(
          castSeed,
          roundNo,
          queueLength(queueStage, "phone"),
        )}
        wide={queueLength(queueStage, "wide")}
        impatient={rush}
        steppedUp={phase === "playing" && roundNo > 0 ? roundNo : undefined}
      />
      {/* The first traveller waits at the shutter, then is served there. */}
      {waiting && (
        <span className={styles.atWindow}>
          <TravellerSprite who={travellerAt(castSeed, roundNo)} face="stand" />
        </span>
      )}
      {phase === "playing" && roundNo > 0 && (
        <span key={`leaving-${String(roundNo)}`} className={styles.leaving}>
          <TravellerSprite
            who={travellerAt(castSeed, roundNo - 1)}
            face="walk"
          />
        </span>
      )}
      {!waiting && (
        <Hatch
          key={`hatch-${String(roundNo)}`}
          state={state}
          fuseLit={fuseLit}
          who={travellerAt(castSeed, roundNo)}
          walkUp={roundNo > 0}
          onSpoken={onSpoken}
        />
      )}
      <Points state={state} />
    </>
  );
}

/** The points a served traveller brought, by them, with the combo. */
function Points({ state }: { state: DuelState }) {
  const t = useTranslations();

  const { phase, outcome, combo, fxKey } = state;

  if (phase !== "resolving" || outcome?.reason !== "correct") {
    return null;
  }

  return (
    <span key={fxKey} className={styles.points} aria-hidden="true">
      {t("pointsLabel", { points: scoredPoints(outcome) })}
      {combo > 1 && <small>{t("arcade.combo", { n: combo })}</small>}
    </span>
  );
}

/** Over the scene: the countdown as the shutter goes up, and RUSH HOUR when a stage is cleared. */
function SceneBands({ state }: { state: DuelState }) {
  const t = useTranslations();

  const { phase, count, outcome, stage } = state;
  const rush = phase === "resolving" && outcome?.stageCleared;

  return (
    <div className={g.countdownLive} role="status" aria-live="assertive">
      {phase === "countdown" && <ArcadeCountdown count={count} />}
      {rush && (
        <span className={styles.rush}>
          <b>{t("numbers.rushHour")}</b>
          <span>{t("numbers.rushHourLine", { stage: stage + 1 })}</span>
        </span>
      )}
    </div>
  );
}
