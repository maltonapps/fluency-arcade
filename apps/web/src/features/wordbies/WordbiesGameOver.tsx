import { missedStudyIds } from "@fluency-arcade/core/features/study/studySets";
import type { WordbiesState } from "@fluency-arcade/core/features/wordbies/wordbies";
import {
  gotThrough,
  knockedOut,
} from "@fluency-arcade/core/features/wordbies/wordbiesRecord";
import { missesOf, padScore } from "@fluency-arcade/core/game/duel";
import type { PlayedRound } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { type CSSProperties, useId } from "react";

import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { Stik } from "@fluency-arcade/web-ui/features/coach/Stik.tsx";

import { TickIcon } from "../../components/icons/MarkIcons";
import { GameOverPanel } from "../duel/GameOverPanel";
import { NewBest } from "../duel/NewBest";
import { LevelNudge } from "../level-check/LevelNudge";

import game from "../duel/game.module.css";
import o from "../duel/gameOver.module.css";
import w from "./wordbies.module.css";

/** The Wordbies at the top of game over, at Stik, who winces. */
const MOB = 3;

/** Words, each with its answer beside a tick (round 68: the heading says whether they got through), in the shipped review list's rows. */
function WordRows({ rounds }: { rounds: PlayedRound[] }) {
  return (
    <ol className={o.list}>
      {/* Index keys: the list is fixed at game over. */}
      {rounds.map(({ round }, i) => (
        <li key={i} className={o.row}>
          <LangSpan t={round.prompt} className={o.asked} />
          <span className={`${o.line} ${o.answer}`}>
            <TickIcon className={o.icon} />
            <LangSpan t={round.reveal} />
          </span>
        </li>
      ))}
    </ol>
  );
}

/** The words that reached Stik, then the ones knocked out, folded away. */
function Review({
  misses,
  knocked,
}: {
  misses: PlayedRound[];
  knocked: PlayedRound[];
}) {
  const t = useTranslations();
  const headingId = useId();

  return (
    <section className={o.review} aria-labelledby={headingId}>
      <h2 id={headingId} className={o.heading}>
        {t("wordbies.gotThrough", { n: misses.length })}
      </h2>
      <WordRows rounds={misses} />
      {knocked.length > 0 && (
        <details className={w.knockedOut}>
          <summary className={`${o.heading} ${w.knockedOutHeading}`}>
            {t("wordbies.knockedOut", { n: knocked.length })}
          </summary>
          <WordRows rounds={knocked} />
        </details>
      )}
    </section>
  );
}

/**
 * A Wordbies run's game over (round 53, `Wd53ADeskOver`): Stik wincing with
 * Wordbies at the door, then the shipped solo game over with the wave
 * reached, GOT THROUGH and KNOCKED OUT, and START to play again.
 */
export function WordbiesGameOver({
  state,
  pack,
  onStart,
  onRetrySave,
}: {
  state: WordbiesState;
  pack: LanguagePack;
  onStart: () => void;
  /** TRY AGAIN, when the run wasn't saved. */
  onRetrySave: () => void;
}) {
  const t = useTranslations();

  const misses = gotThrough(state);
  const knocked = knockedOut(state);

  return (
    <>
      <div className={`${game.overStrip} ${w.overStrip}`} aria-hidden="true">
        <Stik pose="miss" className={w.overStik} />
        {Array.from({ length: MOB }, (_, i) => (
          <span
            key={i}
            className={`${w.wordbie} ${w.mob}`}
            style={{ "--i": i } as CSSProperties}
          />
        ))}
      </div>
      <GameOverPanel
        state={{ ...state, practice: false }}
        pack={pack}
        onStart={onStart}
        onRetrySave={onRetrySave}
        coach={null}
        missed={{
          itemIds: missedStudyIds(
            pack,
            missesOf(state.rounds).map((m) => m.round.itemId),
          ),
          from: "wordbies",
        }}
        nudge={
          <LevelNudge
            game="wordbies"
            rounds={state.rounds.length}
            right={state.rounds.length - missesOf(state.rounds).length}
          />
        }
        result={
          <>
            {t("wordbies.result", {
              score: padScore(state.score),
              wave: state.wave,
            })}
            <NewBest state={state} />
          </>
        }
        review={
          misses.length > 0 && <Review misses={misses} knocked={knocked} />
        }
      />
    </>
  );
}
