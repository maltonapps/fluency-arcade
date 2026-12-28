import {
  boardWords,
  NO_EDGES,
} from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import type { Outcome, Round } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";
import { useRef } from "react";

import { ComebackSparks } from "@/features/duel/ComebackSparks";
import { useFitHeight } from "@/lib/useFitText";

import { wordBreakStyle } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import game from "@/features/duel/game.module.css";

import styles from "./sentence.module.css";

/**
 * The sentence as built so far, in a box of fixed height; a word taps back
 * out. The sentence's opening and final punctuation sit fixed around the
 * words (the final one greyed until every word is placed), and the word
 * placed first shows a capital, as `builtSentence` checks it. The cursor and
 * the final punctuation share the last word's slot, so they wrap with it,
 * never alone.
 */
export function BuiltSentence({
  round,
  placed,
  outcome,
  live,
  onTakeBack,
}: {
  round: Round;
  placed: readonly number[];
  /** Set once the round has resolved: the words show right if the player got it, wrong otherwise. */
  outcome: Outcome | null;
  /** Whether a placed word can be taken back: false once the round has resolved. */
  live: boolean;
  onTakeBack: (tile: number) => void;
}) {
  const t = useTranslations();

  const ref = useRef<HTMLDivElement>(null);

  useFitHeight(ref, [placed.length]);
  const tiles = round.options ?? [];
  const { start, end } = round.edges ?? NO_EDGES;
  const complete = placed.length === tiles.length;
  const mark = outcome
    ? outcome.loser === "rival"
      ? styles.right
      : styles.wrong
    : "";

  const tail = (
    <>
      {!outcome && !complete && (
        <span className={styles.cursor} aria-hidden="true" />
      )}
      {end && (
        <span
          className={`${styles.edge} ${styles.final} ${complete ? "" : styles.edgeWaiting}`}
        >
          {end}
        </span>
      )}
    </>
  );

  return (
    <div
      ref={ref}
      className={`${styles.built} ${round.joined ? styles.joined : ""} ${mark} ${outcome?.comeback ? game.promptComeback : ""}`}
      role="group"
      aria-label={t("sentence.answerRow")}
      lang={round.answerLang.code}
      dir={round.answerLang.dir}
      style={wordBreakStyle(round.answerLang)}
    >
      {start && (
        <span className={`${styles.edge} ${styles.opening}`}>{start}</span>
      )}
      {boardWords(round, placed).map((word, k) => (
        <span key={placed[k]} className={styles.slot}>
          <Button
            silent
            className={styles.word}
            aria-disabled={!live}
            onClick={() => onTakeBack(placed[k])}
          >
            {word}
          </Button>
          {k === placed.length - 1 && tail}
        </span>
      ))}
      {placed.length === 0 && tail}
      {outcome?.comeback && <ComebackSparks />}
    </div>
  );
}
