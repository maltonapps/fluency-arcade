"use client";

import type { StudyChoice } from "@fluency-arcade/core/features/study/studyBoard";
import {
  type DeckCounts,
  exerciseFirst,
} from "@fluency-arcade/core/features/study/studyExercises";
import { practiceMinutes } from "@fluency-arcade/core/features/wordbook/dueToday";
import { findItem, loadPack } from "@fluency-arcade/core/packs/index";
import { useTranslations } from "next-intl";
import { type CSSProperties, use } from "react";

import { WordWithReading } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { PlayIcon } from "../../components/icons/PlayIcon";
import { useMenuScreen } from "../../components/MenuScreen";

import b from "./board.module.css";

/**
 * YOUR SESSION (#1415, round 79 option A): the first card's front, then
 * about how many minutes at the account's average answer time (`answerMs`;
 * null when unknown) beside START as STUDY N. On a phone it has no frame,
 * the card fills the room between the board and START, and is left out
 * where that room is too small. A guest has the sign-in ask in the card's
 * place and SIGN IN in START's.
 */
export function SessionPanel({
  choice,
  deck,
  answerMs,
  dealing,
  onStart,
}: {
  choice: StudyChoice;
  /** Null while unknown (the shelf didn't load): START still deals. */
  deck: DeckCounts | null;
  answerMs: number | null;
  dealing: boolean;
  onStart: () => void;
}) {
  const t = useTranslations();
  const { account, openSignIn } = useMenuScreen();
  const empty = deck?.words === 0;

  if (account.user == null) {
    return (
      <section
        className={`${b.session} ${b.sessionGuest}`}
        aria-label={t("study.board.session")}
      >
        <div className={b.ask}>
          <h2 className={b.askTitle}>{t("study.guestTitle")}</h2>
          <span className={b.askBody}>{t("study.guestBody")}</span>
        </div>
        <div className={b.go}>
          <Button
            variant="primary"
            size="menu"
            className={b.start}
            onClick={openSignIn}
          >
            {t("account.signIn")}
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className={b.session} aria-label={t("study.board.session")}>
      <div className={b.room}>
        {deck && <FirstCard deck={deck} choice={choice} />}
      </div>
      <div className={b.go}>
        {answerMs !== null && !empty && (
          <span className={b.minutes}>
            {t("study.board.minutes", {
              min: practiceMinutes(choice.size, answerMs),
            })}
          </span>
        )}
        <StartButton
          empty={empty}
          dealing={dealing}
          size={choice.size}
          onStart={onStart}
        />
      </div>
    </section>
  );
}

/** START as STUDY N, greyed with nothing to deal. */
function StartButton({
  empty,
  dealing,
  size,
  onStart,
}: {
  empty: boolean;
  dealing: boolean;
  size: number;
  onStart: () => void;
}) {
  const t = useTranslations();

  return (
    <Button
      variant="primary"
      size="menu"
      className={`${b.start} ${empty ? b.startOff : ""}`}
      aria-disabled={empty || dealing}
      onClick={() => {
        if (!empty && !dealing) {
          onStart();
        }
      }}
    >
      {empty ? (
        t("study.board.nothing")
      ) : (
        <>
          <PlayIcon className={b.play} />
          {t("study.studyCount", { n: size })}
        </>
      )}
    </Button>
  );
}

/**
 * The first card's front, in its direction: the target word under target
 * → base, its meaning under base → target. Under BOTH the first card's way
 * is only dealt at START, so it shows both sides, the word over its
 * meaning. None for a deck with nothing to deal. Waits for the pack's
 * words, inside the screen's one Suspense.
 */
function FirstCard({
  deck,
  choice,
}: {
  deck: DeckCounts;
  choice: StudyChoice;
}) {
  const { pack } = useMenuScreen();
  const full = use(loadPack(pack.meta.id));
  const id = exerciseFirst(choice.type, deck);
  const item = id === undefined ? undefined : findItem(full, id);

  if (!item || (item.kind !== "word" && item.kind !== "phrase")) {
    return null;
  }

  const { target, base } = full.meta;
  const { direction } = choice;
  const [meaning] = item.base;
  const front = direction === "toTarget" ? meaning : item.target;

  return (
    <div
      className={`${b.card} ${front.length > LONG_FRONT ? b.cardLong : ""}`}
      style={longestWord(front)}
    >
      {direction !== "toTarget" && (
        <span lang={target.code} dir={target.dir}>
          <WordWithReading
            text={item.target}
            reading={item.kind === "word" ? item.reading : undefined}
          />
        </span>
      )}
      {direction !== "toBase" && (
        <span
          lang={base.code}
          dir={base.dir}
          className={direction === "both" ? b.cardMeaning : undefined}
        >
          {meaning}
        </span>
      )}
    </div>
  );
}

/** A front longer than this is set smaller: it takes several lines. */
const LONG_FRONT = 20;

/** The front's longest word, in letters, which its text size is held to, so none breaks. */
const longestWord = (text: string) =>
  ({
    "--longest": Math.max(...text.split(" ").map((word) => word.length)),
  }) as CSSProperties;
