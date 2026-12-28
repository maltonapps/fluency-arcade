import {
  type DuelState,
  padScore,
  scoredPoints,
} from "@fluency-arcade/core/game/duel";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { HeartRow } from "../../components/ui/PixelHeart";
import { DailyProgress } from "../daily/DailySquares";

import styles from "./game.module.css";

/** Your hearts, the heart that just broke breaking. */
function YourHearts({ state }: { state: DuelState }) {
  const t = useTranslations();

  const { hearts, maxHearts, hurtKey } = state;
  // The heart that just broke is the first empty slot of your row.
  const breaking = hurtKey ? hearts.you : null;

  return (
    <div className={styles.hudSide}>
      <span className={styles.hudLabel}>{t("you")}</span>
      <HeartRow
        count={hearts.you}
        max={maxHearts}
        color="var(--player)"
        breakingIndex={breaking}
        fxKey={hurtKey}
        label={t("heartsAria", {
          who: t("you"),
          n: hearts.you,
          max: maxHearts,
        })}
      />
    </div>
  );
}

/**
 * Top of the board: your hearts, the score, and stage progress underneath (a
 * daily challenge's squares, or `progress`, instead). An arcade game has no
 * stage bar: its stage is named over the score, as Wordbies' wave is.
 */
export function Hud({
  state,
  progress,
  arcade = false,
  combo = false,
}: {
  state: DuelState;
  /** In the stage bar's place: a story game's line squares, a training's words. */
  progress?: ReactNode;
  arcade?: boolean;
  /** An arcade game's combo beside the score, in place of the points just scored (Ticket office's show in its scene). */
  combo?: boolean;
}) {
  const t = useTranslations();

  const { outcome, animating, fxKey, phase, stage } = state;
  // The points just scored: this outcome's, or on a Matching pairs board the latest right pair still animating.
  const pair = animating.findLast((a) => a.reason === "correct");
  const scored =
    phase === "resolving" && outcome?.reason === "correct"
      ? {
          key: fxKey,
          points: scoredPoints(outcome),
        }
      : phase === "playing"
        ? pair
        : undefined;

  return (
    <>
      <div className={styles.hud}>
        {/* A daily challenge and a training have no hearts of yours (round 45, option A): their name stands in their place (board Dl60A*). */}
        {state.dailyTotal == null && state.training == null ? (
          <YourHearts state={state} />
        ) : (
          <div className={styles.hudSide}>
            <span className={styles.hudLabel}>
              {state.training ? t("training.title") : t("daily.tag")}
            </span>
          </div>
        )}
        <div className={styles.scoreBox} aria-live="polite">
          {state.practice ? (
            <span className={styles.best}>{t("practice.tag")}</span>
          ) : arcade ? (
            <StageLine name={t("arcade.stage", { stage })} best={state.best} />
          ) : (
            state.best != null && (
              <span className={styles.best}>
                {t("best", { score: padScore(state.best) })}
              </span>
            )
          )}
          <span className={styles.scoreRow}>
            {combo && <ComboTag combo={state.combo} />}
            {!combo && scored && (
              <span key={`pts-${scored.key}`} className={styles.pointsTag}>
                {t("pointsLabel", { points: scored.points })}
              </span>
            )}
            <span
              className={styles.score}
              role="img"
              aria-label={`${t("score")} ${state.score}`}
            >
              {padScore(state.score)}
            </span>
          </span>
        </div>
      </div>
      {/* A daily challenge shows its items instead of stages; a Matching pairs board is the stage, with its own fuse instead of a bar. */}
      {!arcade &&
        (progress ??
          (state.dailyTotal != null ? (
            <DailyProgress state={state} />
          ) : (
            !state.round.board && <StageProgress state={state} stage={stage} />
          )))}
    </>
  );
}

/**
 * The line over an arcade game's score, written one way in every game
 * (#1347): its stage, wave or bowl, then the account's best where it has one.
 */
export function StageLine({
  name,
  best,
}: {
  name: string;
  best: number | null | undefined;
}) {
  const t = useTranslations();

  return (
    <span className={styles.best}>
      {name}
      {best != null && ` · ${t("best", { score: padScore(best) })}`}
    </span>
  );
}

/** An arcade game's combo beside the score, from two right in a row. */
export function ComboTag({ combo }: { combo: number }) {
  const t = useTranslations();

  return (
    combo > 1 && (
      <span
        className={styles.comboTag}
        role="img"
        aria-label={t("arcade.comboAria", { n: combo })}
      >
        {t("arcade.combo", { n: combo })}
      </span>
    )
  );
}

/**
 * Right answers still needed for the next stage. In solo play each chunk is
 * one of the CPU rival's hearts (ADR 0005); the reducer still counts hearts.
 */
function StageProgress({ state, stage }: { state: DuelState; stage: number }) {
  const t = useTranslations();

  const max = state.maxHearts;
  const done = max - state.hearts.rival;
  // On a comeback the chunk that just broke glints before it settles.
  const glint =
    state.phase === "resolving" && state.outcome?.comeback ? done - 1 : -1;

  return (
    <div
      className={styles.stageProgress}
      role="meter"
      aria-label={t("stageProgressAria", { stage, n: done, max })}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={done}
    >
      {Array.from({ length: max }, (_, i) => (
        <span
          key={i === glint ? `glint-${state.fxKey}` : i}
          className={
            i === glint
              ? `${styles.stageChunkOn} ${styles.stageChunkGlint}`
              : i < done
                ? styles.stageChunkOn
                : undefined
          }
        />
      ))}
    </div>
  );
}
