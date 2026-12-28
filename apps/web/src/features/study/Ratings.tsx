"use client";
import {
  type ComeBack,
  comeBackIn,
} from "@fluency-arcade/core/features/study/comeBack";
import {
  sessionComeBackTimes,
  type StudyCard,
  type StudySession,
} from "@fluency-arcade/core/features/study/flashcards";
import {
  type CardRating,
  RATINGS,
} from "@fluency-arcade/core/game/fsrs/cardOf";
import { useTranslations } from "next-intl";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import type { Translator } from "@fluency-arcade/web-ui/i18n/translator.ts";

import c from "./session.module.css";

const comeBackText = (t: Translator, when: ComeBack) =>
  when.unit === "soon"
    ? t("study.comeBack.soon")
    : t(`study.comeBack.${when.unit}`, { n: when.n });

/**
 * The four ratings under a flipped card (keys 1 to 4), each with when the
 * card would come back: FSRS's own preview from the card's answers so far,
 * this session's included, as of the flip.
 */
export function Ratings({
  card,
  session,
  flippedAt,
  onRate,
}: {
  card: StudyCard;
  session: StudySession;
  flippedAt: number;
  onRate: (rating: CardRating) => void;
}) {
  const t = useTranslations();
  const now = new Date(flippedAt);
  const times = sessionComeBackTimes(card, session, now);

  return (
    <div role="group" aria-label={t("study.rateGroup")} className={c.ratings}>
      {RATINGS.map((rating, i) => {
        const when = comeBackText(
          t,
          comeBackIn(times[rating].getTime() - now.getTime()),
        );
        const name = t(`study.ratings.${rating}`);

        return (
          <Button
            key={rating}
            className={`${c.rate} ${c[rating]}`}
            aria-label={t("study.rateAria", { rating: name, key: i + 1, when })}
            // eslint-disable-next-line jsx-a11y/no-autofocus -- focus moves to the next action (docs/standards/ui-and-accessibility.md section 6): after a flip, GOOD, so Enter rates as Anki's default does.
            autoFocus={rating === "good"}
            onClick={() => onRate(rating)}
          >
            <span className={c.rateNumber} aria-hidden="true">
              {i + 1}
            </span>
            <span className={c.rateName}>{name}</span>
            <span className={c.rateWhen}>{when}</span>
          </Button>
        );
      })}
    </div>
  );
}
