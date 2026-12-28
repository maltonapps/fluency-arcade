import {
  hintAnswer,
  letterCount,
  maskedAnswer,
} from "@fluency-arcade/core/features/wordbies/wordbiesHints";
import {
  wordbiesHowToSteps,
  type WordbiesMode,
} from "@fluency-arcade/core/features/wordbies/wordbiesMode";
import { withWordChoices } from "@fluency-arcade/core/game/minigames/multiple-choice/multipleChoiceRounds";
import { wordStrikeRules } from "@fluency-arcade/core/game/minigames/word-strike/wordStrikeRounds";
import type { Direction, Round } from "@fluency-arcade/core/game/types";
import { findItem } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import { HowToStep } from "@/components/HowToParts";

import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import tm from "@/components/title.module.css";

import w from "./wordbies.module.css";

/** The last step's tag halfway through filling in: half the answer's letters, rounded down. */
const halfShown = (round: Round) => {
  const answer = hintAnswer(round);

  return maskedAnswer(answer, Math.floor(letterCount(answer) / 2));
};

/**
 * Wordbies' HOW TO PLAY steps, drawn with the run's own parts and the pack's
 * first word, as a run deals it (Word Strike's round, in the chosen
 * direction): a Wordbie walking in with its tag, the answer typed, or on
 * EASY picked from four as a run deals them (#1252), and, on
 * NORMAL, the tag filling in a letter at a time (EASY's picks and HARD's
 * tags never do, #977, #1252).
 */
export function WordbiesSteps({
  pack,
  direction,
  mode,
}: {
  pack: LanguagePack;
  direction: Direction;
  mode: WordbiesMode;
}) {
  const t = useTranslations();

  const round = wordStrikeRules.sampleRound(pack, {
    direction,
    difficulty: "normal",
  });
  const { prompt, reveal } = round;
  const steps = wordbiesHowToSteps(mode);
  const [walk, answer] = steps;
  // The letters step, on NORMAL only.
  const letters = steps.at(2);

  return (
    <>
      <HowToStep
        n={1}
        text={t(walk)}
        visual={
          <span className={w.step} aria-hidden="true">
            <LangSpan t={prompt} className={w.tag} />
            <span className={w.wordbie} />
          </span>
        }
      />
      <AnswerStep
        pack={pack}
        direction={direction}
        round={round}
        mode={mode}
        text={t(answer)}
      />
      {letters && (
        <HowToStep
          n={3}
          text={t(letters)}
          visual={
            <span className={w.step} aria-hidden="true">
              <span className={w.tag}>
                <LangSpan t={prompt} />
                <span lang={reveal.lang} dir={reveal.dir} className={w.hint}>
                  {halfShown(round)}
                </span>
              </span>
            </span>
          }
        />
      )}
    </>
  );
}

/**
 * Step 2: the answer typed and ENTER, or on EASY the right one of the four
 * a run deals, marked, as Ticket office's EASY step shows it (#1252): the
 * wrong ones can be long ("to cross (a road or river)"), and four don't fit
 * the step's box at a readable size.
 */
function AnswerStep({
  pack,
  direction,
  round,
  mode,
  text,
}: {
  pack: LanguagePack;
  direction: Direction;
  round: Round;
  mode: WordbiesMode;
  /** The step's line, `wordbiesHowToSteps`' for the mode. */
  text: string;
}) {
  const t = useTranslations();
  const { reveal } = round;
  const word = findItem(pack, round.itemId);
  // The right one as the pick shows it, not the reveal's "水 / みず".
  const picked =
    mode.answerBy === "pick" && word?.kind === "word"
      ? withWordChoices(pack, word, round, direction).options?.find((o) =>
          round.accepted.includes(o),
        )
      : undefined;

  return picked ? (
    <HowToStep
      n={2}
      text={text}
      visual={
        <span
          lang={reveal.lang}
          dir={reveal.dir}
          className={`${tm.stepChip} ${tm.stepChipOn} ${w.stepPick}`}
        >
          {picked}
        </span>
      }
    />
  ) : (
    <HowToStep
      n={2}
      text={text}
      visual={
        <>
          <span className={tm.stepInput} lang={reveal.lang} dir={reveal.dir}>
            {reveal.text}
          </span>
          <span className={tm.stepKey}>{t("enterKey")}</span>
        </>
      }
    />
  );
}
