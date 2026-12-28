"use client";

import { useTranslations } from "next-intl";

import { FeedbackBand } from "@/features/duel/FeedbackBand";
import { FuseBar } from "@/features/duel/FuseBar";

import { wordBreakStyle } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import type { PlayAreaProps } from "../../types";
import { WordBank } from "../shared/WordBank";
import { BuiltSentence } from "./BuiltSentence";
import { useSentenceTiles } from "./useSentenceTiles";

import game from "@/features/duel/game.module.css";

import styles from "./sentence.module.css";

/**
 * Sentence building's board while a round is on (design canvas, design C): the
 * line to translate, the sentence being built and the fuse, over a strip of the
 * words to place, CHECK at the end of their last row. The right or wrong band
 * covers the strip.
 */
export function SentencePlayArea(props: PlayAreaProps) {
  const { rounds, outcome } = props.state;

  // Keyed by the round's number, so each round starts with nothing placed.
  return <SentenceRound key={rounds.length - (outcome ? 1 : 0)} {...props} />;
}

function SentenceRound({ state, pack, fuseLit, onSubmit }: PlayAreaProps) {
  const t = useTranslations();

  const { round, phase } = state;
  const live = phase === "playing";
  const { placed, complete, tileRefs, checkRef, place, takeBack, check } =
    useSentenceTiles(round, live, onSubmit);
  const { outcome } = state;

  return (
    <>
      <div className={styles.play}>
        <p
          className={styles.prompt}
          lang={round.prompt.lang}
          dir={round.prompt.dir}
          style={wordBreakStyle(round.prompt)}
        >
          {round.prompt.text}
        </p>
        <BuiltSentence
          round={round}
          placed={placed}
          outcome={outcome}
          live={live}
          onTakeBack={takeBack}
        />
        <FuseBar lit={fuseLit} active />
      </div>
      <div className={styles.strip}>
        <WordBank
          round={round}
          placed={placed}
          live={live}
          tileRefs={tileRefs}
          onPlace={place}
        >
          <Button
            ref={checkRef}
            variant="primary"
            className={`${game.goldButton} ${styles.check}`}
            aria-disabled={!live || !complete}
            onClick={check}
          >
            {t("sentence.check")}
          </Button>
        </WordBank>
        <FeedbackBand state={state} pack={pack} cover />
      </div>
    </>
  );
}
