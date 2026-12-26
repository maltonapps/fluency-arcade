"use client";

import {
  type DuelState,
  missesOf,
  padScore,
} from "@fluency-arcade/core/game/duel";
import {
  numberKindOf,
  shownAnswer,
} from "@fluency-arcade/core/game/minigames/numbers/numberPrompts";
import { travellerAt } from "@fluency-arcade/core/game/minigames/numbers/ticketOffice";
import type { PlayedRound } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";
import { useId } from "react";

import { TickIcon } from "@/components/icons/MarkIcons";
import { LangSpan, wordBreakStyle } from "@/components/LangSpan";
import { Stik } from "@/features/coach/Stik.tsx";
import { NewBest } from "@/features/duel/NewBest";
import { MissLine } from "@/features/duel/ReviewList";
import type { ArcadeResultProps } from "@/game/types";

import { Platform, TravellerSprite } from "./Platform";

import game from "@/features/duel/game.module.css";
import o from "@/features/duel/gameOver.module.css";

import styles from "./ticketOffice.module.css";

/**
 * Rounds as review rows (round 68): the kind as a grey word before what the
 * traveller said, a tick and the answer, then on a miss what was typed or
 * picked, struck, or TOO SLOW.
 */
function TicketRows({ rounds }: { rounds: PlayedRound[] }) {
  const t = useTranslations();

  return (
    <ol className={o.list}>
      {/* Index keys: the list is fixed at game over. */}
      {rounds.map((played, i) => {
        const { round } = played;
        const kind = numberKindOf(round);

        return (
          <li key={i} className={o.row}>
            <span className={o.asked}>
              <span className={styles.reviewKind}>
                {t(`numbers.kinds.${kind}`)}
              </span>
              <LangSpan t={round.prompt} style={wordBreakStyle(round.prompt)} />
            </span>
            <span className={`${o.line} ${o.answer}`}>
              <TickIcon className={o.icon} />
              <LangSpan t={round.reveal} />
            </span>
            {played.reason !== "correct" && (
              <MissLine
                miss={{
                  ...played,
                  reason: played.reason,
                  // Typed answers are kept as bare digits; a pick as it was shown.
                  given:
                    played.given && !round.options
                      ? shownAnswer(kind, played.given)
                      : played.given,
                }}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** NO TICKET, the travellers who left without one, then SERVED folded away. */
function TicketReview({ rounds }: { rounds: PlayedRound[] }) {
  const t = useTranslations();
  const headingId = useId();

  const misses = missesOf(rounds);
  const served = rounds.filter((r) => r.reason === "correct");

  return (
    <section className={o.review} aria-labelledby={headingId}>
      <h2 id={headingId} className={o.heading}>
        {t("numbers.noTicket", { n: misses.length })}
      </h2>
      <TicketRows rounds={misses} />
      {served.length > 0 && (
        <details className={styles.served}>
          <summary className={`${o.heading} ${styles.servedHeading}`}>
            {t("numbers.served", { n: served.length })}
          </summary>
          <TicketRows rounds={served} />
        </details>
      )}
    </section>
  );
}

/** Ticket office's game over result, in place of the score: SCORE · SERVED and NEW BEST (round 63, `Tk63BFOver*`). */
export function TicketResult({ state }: ArcadeResultProps) {
  const t = useTranslations();

  const served = state.rounds.length - missesOf(state.rounds).length;

  return (
    <>
      {t("numbers.result", { score: padScore(state.score), served })}
      <NewBest state={state} />
    </>
  );
}

/** Game over's list in place of the rounds lost: NO TICKET then SERVED, or false when every traveller was served. */
export const ticketReview = (state: DuelState) =>
  missesOf(state.rounds).length > 0 && <TicketReview rounds={state.rounds} />;

/** Game over's picture over the panel: the shutter down and the last traveller stomping off. */
export function ClosedOffice({ state }: { state: DuelState }) {
  const { castSeed, rounds } = state;

  return (
    <div
      className={`${game.overStrip} ${styles.scene} ${styles.closed}`}
      aria-hidden="true"
    >
      <Platform
        shutter
        stik={<Stik pose="miss" />}
        people={
          rounds.length > 0 && (
            <span className={styles.stomping}>
              <TravellerSprite
                who={travellerAt(castSeed, rounds.length - 1)}
                face="stand"
              />
            </span>
          )
        }
      />
    </div>
  );
}
