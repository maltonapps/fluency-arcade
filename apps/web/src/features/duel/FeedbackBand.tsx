import type { DuelState } from "@fluency-arcade/core/game/duel";
import {
  type FeedbackBandContent,
  feedbackBandContent,
} from "@fluency-arcade/core/game/feedbackBandContent";
import type { LangText } from "@fluency-arcade/core/game/types";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import {
  LangSpan,
  wordBreakStyle,
} from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import { useFitBandWord } from "./useFitBandWord";

import styles from "./game.module.css";

const TONE: Record<FeedbackBandContent["tone"], string> = {
  right: styles.bandRight,
  wrong: styles.bandWrong,
  stage: styles.bandStage,
};

/** The band's word: the round's answer, or one of the pack's feedback words in the target language. */
function bandWord(
  word: FeedbackBandContent["word"],
  reveal: LangText,
  pack: PackShell,
): ReactNode {
  if (word === null) {
    return null;
  }

  if (word === "reveal") {
    return <LangSpan t={reveal} />;
  }

  const { target } = pack.meta;
  const { feedback } = pack;

  return (
    <span lang={target.code} dir={target.dir}>
      {feedback[word] ?? feedback.correct}
    </span>
  );
}

/**
 * The band over the bottom of the prompt after an outcome: one pixel label
 * and one target- or base-language word. Nothing shows while playing.
 * Which band shows is `feedbackBandContent`'s call.
 */
export function FeedbackBand({
  state,
  pack,
  cover = false,
}: {
  state: DuelState;
  pack: PackShell;
  /** Sentence building: the band covers the whole strip, and a whole sentence wraps in it. */
  cover?: boolean;
}) {
  const t = useTranslations();

  const { phase, round, fxKey } = state;
  const { bandRef, labelRef, wordRef } = useFitBandWord(cover, [phase, fxKey]);
  const band = feedbackBandContent(state, t);
  const word = band && bandWord(band.word, round.reveal, pack);

  return (
    <div
      className={`${styles.bandSlot} ${cover ? styles.bandCover : ""}`}
      style={cover ? wordBreakStyle(round.reveal) : undefined}
      role="status"
      aria-live="polite"
    >
      {band && (
        <div
          ref={bandRef}
          key={`${phase}-${fxKey}`}
          className={`${styles.band} ${TONE[band.tone]}`}
        >
          <span ref={labelRef} className={styles.bandLabel}>
            {band.label}
          </span>
          {word && (
            <span ref={wordRef} className={styles.bandWord}>
              {word}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
