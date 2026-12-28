"use client";
import type { StudyCard } from "@fluency-arcade/core/features/study/flashcards";
import type { StudySession } from "@fluency-arcade/core/features/study/flashcards";
import type { CardRating } from "@fluency-arcade/core/game/fsrs/cardOf";
import type {
  LanguageInfo,
  PhraseItem,
  WordItem,
} from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { WordWithReading } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { Ratings } from "./Ratings";
import type { StudyRun } from "./studyDealing";

import c from "./session.module.css";

/** A prompt this long or longer shows smaller, so a base meaning fits the card. */
const LONG_PROMPT = 8;

/**
 * One flashcard (board St58A*, card front and flipped): the prompt on its
 * front, in its direction's prompt kind (the target word, or its main
 * meaning), which a click, Space or Enter flips; then the answer (the target
 * word, its meanings and its pack note) over the four ratings.
 */
export function Flashcard({
  run,
  card,
  item,
  session,
  setName,
  onFlip,
  onRate,
}: {
  run: StudyRun;
  card: StudyCard;
  /** A word, or a phrase the daily challenge asked (DUE takes it under to-base). */
  item: WordItem | PhraseItem;
  session: StudySession;
  setName: string;
  onFlip: () => void;
  onRate: (rating: CardRating) => void;
}) {
  const t = useTranslations();
  const { target, base } = run.pack.meta;
  const asksTarget = card.direction === "toBase";
  const prompt = asksTarget ? item.target : item.base[0];

  if (session.flippedAt === null) {
    return (
      <Front
        lang={asksTarget ? target : base}
        prompt={prompt}
        word={
          asksTarget ? (
            <WordWithReading
              text={item.target}
              reading={item.kind === "word" ? item.reading : undefined}
            />
          ) : (
            prompt
          )
        }
        setName={setName}
        onFlip={onFlip}
      />
    );
  }

  return (
    <div className={c.stage}>
      <div className={`${c.card} ${c.cardBack}`}>
        <span className={`${c.corner} ${c.cornerLeft}`}>
          {t("study.answer")}
        </span>
        <span lang={target.code} dir={target.dir} className={c.answer}>
          <WordWithReading
            text={item.target}
            reading={item.kind === "word" ? item.reading : undefined}
          />
        </span>
        <span className={c.rule} aria-hidden="true" />
        <span lang={base.code} dir={base.dir} className={c.meaning}>
          {item.base[0]}
        </span>
        {item.base.length > 1 && (
          <span lang={base.code} dir={base.dir} className={c.others}>
            {item.base.slice(1).join(" · ")}
          </span>
        )}
        {card.note && (
          <p lang={base.code} dir={base.dir} className={c.note}>
            {card.note}
          </p>
        )}
      </div>
      <Ratings
        card={card}
        session={session}
        flippedAt={session.flippedAt}
        onRate={onRate}
      />
    </div>
  );
}

/** A card's front: its prompt's language and study set in the corners, the prompt, and FLIP (Space). */
function Front({
  lang,
  prompt,
  word,
  setName,
  onFlip,
}: {
  lang: LanguageInfo;
  /** The prompt as plain text, for its name and its size. */
  prompt: string;
  word: ReactNode;
  setName: string;
  onFlip: () => void;
}) {
  const t = useTranslations();

  return (
    <div className={c.stage}>
      <Button
        className={c.card}
        aria-label={t("study.flipAria", { prompt })}
        // eslint-disable-next-line jsx-a11y/no-autofocus -- focus moves to the next action (docs/standards/ui-and-accessibility.md section 6): each new card's front.
        autoFocus
        onClick={onFlip}
      >
        <span className={`${c.corner} ${c.cornerLeft}`}>
          {lang.name.toUpperCase()}
        </span>
        <span className={`${c.corner} ${c.cornerRight}`}>{setName}</span>
        <span
          lang={lang.code}
          dir={lang.dir}
          className={`${c.prompt} ${prompt.length >= LONG_PROMPT ? c.promptLong : ""}`}
        >
          {word}
        </span>
      </Button>
      <Button variant="primary" className={c.flip} onClick={onFlip}>
        {t("study.flip")}
        <span className={`${c.key} ${c.flipKey}`}>{t("study.space")}</span>
      </Button>
    </div>
  );
}
