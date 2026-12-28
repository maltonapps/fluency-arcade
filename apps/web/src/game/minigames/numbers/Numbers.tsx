import { ticketOfficeSounds } from "@fluency-arcade/core/features/sound/arcadeDuelSounds";
import {
  sampleNumberRound,
  startNumberDraw,
} from "@fluency-arcade/core/game/minigames/numbers/numberPrompts";
import { ticketHowToSteps } from "@fluency-arcade/core/game/minigames/numbers/ticketOffice";
import { HAS_CONTENT } from "@fluency-arcade/core/game/minigames/shared/content";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import { HowToStep } from "@/components/HowToParts";

import {
  LangSpan,
  wordBreakStyle,
} from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { numberSayer } from "@fluency-arcade/web-ui/game/minigames/numbers/sayNumber.ts";

import { ListenIcon } from "../../../components/icons/ListenIcon";
import type { Minigame, ShowcaseProps } from "../../types";
import { Cells } from "./AnswerBoxes";
import { TicketResult, ticketReview } from "./TicketGameOver";
import { TicketOffice } from "./TicketOffice";

import styles from "./numbers.module.css";

/** HOW TO PLAY's ticket answer: 03:45, in the ticket's own boxes. */
const STEP_TIME = "0345";

/** Says the pack's number prompts, dates in the current year and prices in its currency. */
const sayerFor = (pack: LanguagePack) =>
  numberSayer(
    pack.meta.target.code,
    new Date().getFullYear(),
    pack.meta.currency,
  );

/**
 * HOW TO PLAY at the chosen difficulty (#1248): the traveller's words
 * written out (#878), or at HARD the voice alone, then the answer picked
 * from four at EASY, else typed into the ticket's boxes.
 */
function NumbersHowTo({ pack, opts }: ShowcaseProps) {
  const t = useTranslations();
  const { prompt, written, options, reveal } = sampleNumberRound(
    pack,
    sayerFor(pack),
    opts.difficulty,
  );
  const [ask, answer, paid] = ticketHowToSteps(opts.difficulty);

  return (
    <>
      <HowToStep
        n={1}
        text={t(ask)}
        visual={
          written ? (
            <LangSpan
              t={prompt}
              className={styles.stepWords}
              style={wordBreakStyle(prompt)}
            />
          ) : (
            <ListenIcon saying className={styles.stepSpeaker} />
          )
        }
      />
      <HowToStep
        n={2}
        text={t(answer)}
        visual={
          options ? (
            <span className={styles.stepPick}>{reveal.text}</span>
          ) : (
            <span className={styles.stepCells}>
              <Cells kind="time" shown={STEP_TIME} next={null} />
            </span>
          )
        }
      />
      <HowToStep
        n={3}
        text={t(paid)}
        visual={
          <span className={styles.stepPaid} aria-hidden="true">
            {t("numbers.paid")}
          </span>
        }
      />
    </>
  );
}

export const numbers: Minigame = {
  id: "numbers",
  // Ticket office: a time, a date, a sum, a price or a count heard in the target language, picked from four at EASY, else typed in digits (#1248).
  usesDirection: false,
  usesDifficulty: true,
  hasContent: HAS_CONTENT.numbers,
  sampleRound: (pack, opts) =>
    sampleNumberRound(pack, sayerFor(pack), opts.difficulty),
  startDraw: (pack, opts) =>
    startNumberDraw(pack, sayerFor(pack), {
      year: new Date().getFullYear(),
      difficulty: opts.difficulty,
    }),
  PlayArea: TicketOffice,
  arcade: {
    Result: TicketResult,
    review: ticketReview,
    hudCombo: true,
    sounds: ticketOfficeSounds,
  },
  HowTo: NumbersHowTo,
};
