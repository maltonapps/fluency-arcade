"use client";

import { LETTER_SOUP } from "@fluency-arcade/core/config/letterSoup";
import type { SoupState } from "@fluency-arcade/core/features/letter-soup/soupRun";
import type { Round } from "@fluency-arcade/core/game/types";
import {
  splitTrailingClarifier,
  withoutClarifier,
} from "@fluency-arcade/core/lib/matching";
import { useTranslations } from "next-intl";

import { WordWithReading } from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import { CrossIcon, TickIcon } from "../../components/icons/MarkIcons";
import { useFitClue } from "./useFitClue";

import styles from "../duel/game.module.css";
import s from "./letterSoup.module.css";

/** A clue's word: open while it is still hidden, found (teal, ticked), or left at TIME UP (red, crossed). */
type ClueState = "open" | "found" | "left";

/**
 * One clue: the word's meaning, then the word's own place, which stays empty
 * until the word is found or TIME UP shows it (or from the start where the
 * difficulty's clue shows the word), so nothing moves when it fills. The
 * bracket after a meaning is a note, set smaller on the order slip.
 */
function Clue({
  round,
  status,
  shown,
}: {
  round: Round;
  status: ClueState;
  /** The difficulty's clue shows the word from the start. */
  shown: boolean;
}) {
  const t = useTranslations();
  const { prompt, reveal } = round;
  const { meaning, clarifier } = splitTrailingClarifier(prompt.text);
  const { meaningRef, wordRef } = useFitClue([prompt.text, status]);

  return (
    <li
      className={`${s.clue} ${status === "found" ? s.clueFound : status === "left" ? s.clueLeft : ""}`}
    >
      <span
        ref={meaningRef}
        className={s.meaning}
        lang={prompt.lang}
        dir={prompt.dir}
      >
        <span className={s.main}>
          <WordWithReading text={meaning} reading={prompt.reading} />
        </span>
        {clarifier && (
          <>
            {" "}
            <span className={s.note}>{clarifier}</span>
          </>
        )}
      </span>
      <span ref={wordRef} className={s.wordLine}>
        {status === "found" && (
          <>
            <TickIcon className={s.mark} />
            <span className={styles.srOnly}>{t("letterSoup.clueFound")}</span>
          </>
        )}
        {status === "left" && (
          <>
            <CrossIcon className={s.mark} />
            <span className={styles.srOnly}>{t("letterSoup.clueLeft")}</span>
          </>
        )}
        {(shown || status !== "open") && (
          // The form as it is said, its clarifier left out: the meaning is beside it.
          <span className={s.word} lang={reveal.lang} dir={reveal.dir}>
            {withoutClarifier(reveal.text)}
          </span>
        )}
      </span>
    </li>
  );
}

/**
 * A bowl's clues, one per hidden word in the pot's order. Before a bowl is
 * dealt they are grey blocks, as many as the difficulty's bowl has words.
 */
export function SoupClues({
  state,
  words,
}: {
  state: Pick<SoupState, "dealt" | "found" | "band" | "difficulty">;
  /** The words of the difficulty's bowl: the clues to block out before one is dealt. */
  words: number;
}) {
  const t = useTranslations();
  const { dealt, found, band } = state;

  if (!dealt) {
    return (
      <ol className={s.clues} aria-hidden="true">
        {Array.from({ length: words }, (_, i) => (
          <li key={i} className={`${s.clue} ${s.clueBlank}`} />
        ))}
      </ol>
    );
  }

  return (
    <ol className={s.clues} aria-label={t("letterSoup.cluesLabel")}>
      {/* Index keys: a bowl's clues keep their order. */}
      {dealt.rounds.map((round, i) => (
        <Clue
          key={i}
          round={round}
          status={
            found.includes(i)
              ? "found"
              : band?.kind === "timeUp"
                ? "left"
                : "open"
          }
          shown={LETTER_SOUP.pots[state.difficulty].showsWord}
        />
      ))}
    </ol>
  );
}
